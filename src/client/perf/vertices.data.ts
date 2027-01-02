// The vertex counts the CPU-side builders produce, pinned by scenery.test.ts, runners.test.ts and creatures.test.ts. A
// change that grows one fails CI; one that shrinks one fails too, so a gain is recorded. To change a
// number on purpose: run `npx vitest run src/client/perf`, read the new value in the failure message
// (`<name>: old -> new`), check it is intended (say it in the PR), and edit it here by hand.
// Never edit a number to get CI green without knowing why the count moved. No snapshots: `-u` would
// update them silently.

/**
 * Vertices of a map's opaque scenery (sceneryOf().v, by key of MAPS): `all` of them, `detail` the part
 * of them layDetail() laid (0 on a map with no small detail drawn apart). Measured 2026-12-11 at 48b84290.
 * Landfall 2,019,210 -> 2,031,288 (+12,078, the islets' walls going straight down to a swimmer's feet, the user, 2026-12-11).
 * Highline 647,424 -> 648,258 (+834, the towers' crown 0.38 m higher under a 0.12 m top chamfer fits a storey band more, #799, 2026-12-15).
 * Seraphfall 403,806 -> 445,794 (+41,988, the sanctuary's ruined wall sections round both camps, the user, 2026-12-15).
 * Landfall 2,031,261 -> 2,031,357 (+96, the bunker's roof in six pieces over its rooms, no longer two inside the solid; Tranquility 741,765 -> 741,759 (-6, the command room's west wall starts on the hangar's roof, not in it): map report overlaps closed, the user, 2026-12-17.
 * Tranquility 741,759 -> 727,659 (-14,100, the factions' emblems (emblem/) in place of the ram and falcon statues and banners, the user, 2026-12-23).
 * Highline 648,258 -> 660,006 (+11,748, a banner and a statue on its building at each base, the factions' emblems, highline/crest.ts, the user, 2026-12-23).
 * Landfall 2,037,873 -> 2,049,585 (+11,712, a banner on a mast and a statue on a rock at each camp, the factions' emblems, landfall/crest.ts, the user, 2026-12-23).
 * Seraphfall 445,794 -> 469,890 (+24,096, a banner and a statue at each camp, the factions' emblems, 9,588 of them, and the statues' shrines with their chains, 14,508; seraph/crest/, the user, 2026-12-23).
 * Tranquility 727,659 -> 742,482 (+14,823, the large craters' walls and crests in five strips cut along the lattice's creases, no longer a four-strip ribbon, moonscape/rims.ts, the user, 2027-01-02).
 * Tranquility 742,482 -> 783,762 (+41,280, the arena's own craters, 27 of 3 to 9 m across with round bowls and soft lips, no longer 72 of twelve sides from 1.2 m, moonscape/craters.ts, the user, 2027-01-02).
 * Tranquility 783,762 -> 786,546 (+2,784, the landing pads' plate, disc, ring and lights cut out of each other, no longer stacked 2 cm apart, which flickered from a ship; moonscape/pad.ts, the user, 2027-01-02).
 */
export const SCENERY: Record<string, { all: number; detail: number }> = {
  highline: { all: 660006, detail: 418212 },
  tranquility: { all: 786546, detail: 0 },
  landfall: { all: 2049585, detail: 0 },
  seraphfall: { all: 469890, detail: 0 },
  // The Dictator's palace, the boss mode's arena (the user, 2026-12-19: a new throne room, no
  // budget limit for the boss): first built 2026-12-19, the crowd on its stands the most of it;
  // 2026-12-19, +83 940: two arms on every spectator, which the vertex shader raises (palace/crowd.ts).
  // 2026-12-25, +19 656: the great stair in the bunker's place, each stone's edges bevelled
  // (palace/stair.ts, the user).
  palace: { all: 380742, detail: 0 },
  // The night fort, the infiltration's arena (the user, 2026-12-28); the same day, -2 517: every shape
  // rounded and three watchtowers added (the user), the cover and the far hills lighter; then
  // -10 170: the towers' lamps turn, drawn as pieces of their own (fort/search/); then +24 732: the six
  // lorries redrawn with their holder's emblem on the doors (the user: "improve the lorry"), less the
  // sandbags' hidden under sides; then -1 764: the ways in closed (the user, 2026-12-28: "harder and more
  // discreet"), the loft and its climb, the scrub, less the breach's rubble, its steps, the pump house
  // and faces of the strip's small stones. The
  // weak spots themselves are pieces of the store (fort/weak/), not counted here.
  fort: { all: 588387, detail: 0 },
  // The insurgent city, the uprisings' arena (the user, 2027-01-01): plain volumes, the first playable version (19 512).
  // The same day (the user: "a level among the skyscrapers, in the streets", "all out on the details, without
  // restrictions"): the towers 390 000, nineteen cars 930 000 (whole within 34 m, a lighter body past it), the shops
  // and their insides 430 000, the barricades 277 000, the litter 350 000, most of it by tiles the frustum culls.
  // Then the whole city to the same detail (the user, the same day, of the street's look: "parfait"): the square and the
  // leader's hall 190 000, the station 320 000, the building site and its crane 220 000, the garrison's camp 167 000,
  // walls and towers' feet 165 000, each with a light far version; the towers' unseen backs gone. From the gate 1.85
  // million in 39 draws, from the avenue 1.13 in 35: tiles by distance, and what a house or a tower hides is left out.
  // 22 374 fewer (2027-01-01): the puddles' sheets gone, the shader lays the water itself (client/revolt/wet/).
  // 298 980 more (the user, 2027-01-01: the toppled statue a fighter of the player's faction): the game's own model
  // near, its light level from afar and its farthest in the shadow maps, in place of the hand-made marshal; counted with
  // the Hunter's (revolt/statue/), one faction's drawn at a time.
  // 11 106 more (the user, 2027-01-01: boxes that no longer stick out): the gables where an invisible wall stood, the
  // awnings' stays, rails to their ends (client/revolt/solid.test.ts).
  // 109 884 more (the user, 2027-01-01: "improve the parkour side"): six fire escapes and the tower under the skylight,
  // whole and from afar (client/revolt/street/escapes.ts).
  revolt: { all: 4990515, detail: 0 },
  // The caves, the conquest's first level (docs/CAVES.md; the user, 2026-12-28: "work on the rendering of the cave
  // tunnels", "details"): about half the skin of rock, half what grows and lies on it, most of that drawn within
  // 26 m of the eye only (client/caves/data.ts NEAR). The puddles' fans gone, 9 222 for the stream and its fall (caves/rock/, 2026-12-28).
  // Then 2 867 010 -> 2 583 093 (the user, 2026-12-28: "crystals of every colour"): the skin's quarter-metre faces near
  // the ways gone, nobody saw them (-840 000); in their place the great crystals, the canyon and its sky, the ferns, the
  // nest's eggs, webs and camp, the rocks round the fall.
  // 2026-12-28: the fireflies (by every glow) and the dust of the sunbeams, small cubes, in place of the crossed quads of the beams.
  // Then 2 583 093 -> 4 220 391 (the user, 2026-12-28: "shapes that recall a flow", "crystals in the walls"): the
  // flowstone round every mass, pillar and block and the curtains down the walls (about a million, caves/flow/), the
  // crystals, mushrooms and pools of 80 niches, the lawns' groves, and what grows round each of those glows.
  // Then 4 227 195 -> 4 908 300 (the user, 2026-12-29: a ship waits "in a clearing"): the clearing past the canyon, its
  // cliffs and their rocks 90 000 and more, the jungle over them 220 000, the ferns, bushes, grass and flowers the rest;
  // the river's and the caverns' blocks in folds of flowstone. The ship is in the store, not counted here (15 000
  // vertices for the Terrans', 60 000 for the two others').
  // 2026-12-29: fewer mushrooms at the fainter glows of the marine's ledge (4 908 300 before).
  // Then 2 940 fewer, with the places of the scenes and the waves, which nothing grows on (4 895 358 before). What the rock
  // hides of all this is not drawn (client/caves/sight/): 0.15 to 0.75 million of them a frame.
  // Then 4 892 418 -> 4 896 537: the nest's pillar off the line from its entrance to the wall of eggs, a glow behind the wall
  // (the user, 2026-12-29). The eggs themselves are in the store (client/caves/eggs/), not counted here.
  // Then 4 896 537 -> 4 918 908: the lights that show the way on, some of them groves of caps, and the tall crystals by the
  // ramp out of the crystals (the user, 2026-12-29: no mark, no arrow).
  // Then 4 918 908 -> 5 851 827 (the user, 2026-12-29: "an outdoor passage before arriving in the clearing"): the gorge's 118 m of
  // cliffs, the trees, creepers and ferns over and down them, its water, the clearing's cover. At most 0.8 million are drawn from any one place.
  // Then 5 851 827 -> 6 633 897 (the user, 2026-12-29: "a passage under the water in a tunnel, with crystals, a very beautiful
  // passage"): the pool, the 87 m of tunnel, the drowned chamber and the well, their crystals, weed and anemones. Still at most
  // 0.8 million drawn from any one place.
  // Then 6 633 897 -> 6 694 167 (the user, 2026-12-31: "you can climb on a rock of the scenery", "make them higher"): the
  // clearing's rocks 4.5 to 6 m high in place of 1 to 2.25, what grows on their sides, the stones at their feet.
  caves: { all: 6694167, detail: 0 },
};

/**
 * Vertices of a map's own variant in a mode (maps.ts VARIANTS, by `key:mode`), as SCENERY's. The
 * landing's map, Landfall in 'assault' (docs/ASSAULT.md, the user, 2026-12-19): 442,059 at its first
 * build; 441,588 once its casemates were buried, its seawall panels widened and the middle band
 * given cover, 449,460 with its brow and lips (the main session, 2026-12-19); 449,292 -> 372,000
 * (-77,292) with the sandbags replaced by concrete barriers and gabions and the hedgehogs' yellow
 * tips (the user, 2026-12-21); 464,940 (+92,940) with the hill's palms, ferns and banana plants
 * (shared/beachhead/flora.ts, the user, 2026-12-21: "add trees and vegetation"); 599,658
 * (+134,718) with the hill a dune, marram dotted over it, its ferns in clumps and its palms in clumps, each standing in a
 * mass of leaves drawn at every distance as Landfall's canopy (the user, 2026-12-21); 622,230 (+22,572) with the hedgehogs
 * replaced by steel wedge barriers (the user, 2026-12-21: "oui en acier"); 611,223 (-11,007) with
 * the ferns kept off the trench's rim and the plateau's standing spots (the user, 2026-12-22); 625,413
 * (+14,190) with the ferns' leafless stand-ins drawn from GRASS_FAR to DUNE_FAR, the dune seen
 * from the barges (the main session, 2026-12-22); 675,795 (+50,382) with the marram's tufts of
 * thin blades near the eye and a fan of spikes far off, in place of fern fronds (the main session,
 * 2026-12-22); 676,563 (+768) with the ferns' stand-ins soft domes, one fern in 0.6 (the user,
 * 2026-12-22: "adoucir"); 644,760 (-31,803) with the leaf masses gone and the palms in small dense
 * thickets with ferns between their trunks (the user, 2026-12-22); 674,016 (+29,256) with
 * the thickets a little thicker, a fringe of ferns round each (the user, 2026-12-22: "oui épaissir un peu"); 696,654
 * (+22,638) with the hill raised into cliffs: the rock and its climbs, the barbed wire's placeholder,
 * fewer ferns (the user, 2026-12-22: "put the bunkers much higher, on cliffs"); 691,464
 * (-5,190) with the bunkers' slits cut down for the lower aim and the rock's lip nearer (the user, 2026-12-22);
 * 698,340 (+6,876) with the cliffs' ledges broken and tilted, the fallen boulders and the stones at
 * their foot, fewer ferns before the climbs (the user, 2026-12-22); 698,046 (-294) with the climbs'
 * blocks 0.6 m apart for the bots (2026-12-22); 842,697
 * (+144,651) with the beach 44 m longer and the sand and sea under it, the cliffs drawn from their
 * boxes' strips with a side at each break, the headlands' rocks longer and cut finely to the face a
 * body meets, the nests' gabions (the user, 2026-12-22: "you sometimes go through the rocks", "make the
 * beach longer to cross", "add 2 machine guns"); 795,696 (-47,001) with the cliffs back in broad leaning
 * facets instead of a flute a strip, five more rocks by the bank (2026-12-22); 814,179 (+18,483)
 * with the trenches behind the bunkers, plain walls, and smaller thickets nearer each other (the user,
 * 2026-12-22: "a network of connecting trenches"); 1,354,743 (+540,564) with those trenches dressed: turned
 * earth, revetments, duckboards and fire steps, and the five rounds' equipment (the user, 2026-12-22:
 * "larger round zones holding military equipment (scenery)"); 1,523,487 (+168,744) with that dressing in steps by distance
 * (render/detail/steps.ts, 2026-12-23): its stand-ins are stored beside the fine pieces, but a frame draws one step
 * of a tile, about 0.25M vertices in a round where it drew 1.2M. No vertex cap on a map's look (the user).
 * 1,527,966 (+4,479) with the frigate far out at sea (beachhead/frigate/, the user, 2026-12-31).
 * `landfall:boss:jarl`, the Jarl's den (client/den/, 2026-12-25): 2,003,643, 45,942 under the plain map, whose
 * north camp, its tents and its emblems it takes the place of; 2,064,561 (+60,918) with the den in dark steel, its wall
 * of bevelled plates, its niches, its reactor and its skull masks (the user, 2027-01-01: "more technological").
 * `highline:boss:dreadnought`, the Dreadnought's yard (client/yard/, 2026-12-25), over the plain map's: the
 * hangar and its gantry, six of the eight covers, the fences, the floodlights, the crane and the pad.
 * `seraphfall:boss:kazehime`, Kazehime's nave (client/altar/, 2026-12-25), over the plain map's: its walls and covers, its
 * floor, gates, ropes of charms and maples, and the pieces that drift round it, less three of the plain map's chains.
 */
export const VARIANT_SCENERY: Record<string, { all: number; detail: number }> = {
  // +67,824 (2026-12-31): the storm's sea has its own lines out to 440 m, close enough to carry its swell (weather/sheet.ts).
  // +4,479 the same day: the frigate far out at sea (beachhead/frigate/).
  // +69,462 (the user, 2027-01-01: "make the trenches wider and deeper with mud at the bottom"): their walls 2.4 m high
  // in place of 1.9, fire steps of two to four treads, puddles and footprints, in the three steps by distance; near the eye just under +10 %.
  // +298,623 (the user, 2027-01-01: clearer wire, no plain or square rocks, better bunkers): the
  // bedded cliff and its columns, the scree, the wire in three steps (a tile draws one of them) with its tape and its
  // plates laid once, the casemates and the marram on them. 1,922,235 with both changes together.
  // +42,078 (2027-01-02): the wire over the trenches' banks wherever it still holds a body, fenced and taped on that side too.
  // +19,062 (2027-01-02): short tufts on the hill's grass and banks, 15 cm at most, drawn near the eye alone (beachhead/hill/tufts.ts).
  'landfall:assault': { all: 1983375, detail: 0 },
  'landfall:boss:jarl': { all: 2064561, detail: 0 },
  'highline:boss:dreadnought': { all: 785646, detail: 483915 },
  'seraphfall:boss:kazehime': { all: 761940, detail: 0 },
};

/** Levels of detail of a runner: 0 far, 1 near, 3 close (the Hunter has no level 3 of his own: it draws as 1). */
export const LODS = [0, 1, 3];

/**
 * A ranked room's (conquest) runners standing on a map with no space helmet, by role name, rank
 * and level of detail: their rank's pieces alone (armor/rank/, the user 2026-12-17). Rank 1 wears
 * no plate (the map's armour is off: the marine's 7686, 27990 and 118479, the ninja's 10263, 58818
 * and 133734); the marine's combat uniform (2026-12-21) puts his ranks 1 and 2 at 4446 and 5226
 * at level 0; at rank 9 the marine and the ninja wear it all and their helmets, the Hunter as
 * everywhere else.
 */
export const RANKED: Record<string, Record<number, Record<number, number>>> = {
  MARINE: {
    1: { 0: 4446, 1: 18366, 3: 72858 },
    2: { 0: 5226, 1: 21600, 3: 78678 },
    5: { 0: 5538, 1: 20868, 3: 88611 },
    9: { 0: 8466, 1: 31224, 3: 124257 },
  },
  NINJA: {
    // Dressed after the archer of the Dictator's scene, his pads smaller (2026-12-25; before:
    // 5784/43164/104736, 6156/44052/106536, 9078/52275/143394, 11022/62751/155736).
    // 24 fewer close, here, in RUNNERS and in ZOMBIES (2027-01-01): his softer jaw is 3 to 6 mm further in at its angle, so 8 more
    // triangles of the face lie whole behind the guard, 7 mm or more in from its edge, and are left out (ninja/mask.ts hidden()).
    1: { 0: 5649, 1: 42786, 3: 104430 },
    2: { 0: 6021, 1: 43674, 3: 106230 },
    5: { 0: 8907, 1: 49842, 3: 125646 },
    9: { 0: 10635, 1: 58914, 3: 134718 },
  },
  // Its chest lower and its side armour cut clear of the shoulder (2026-12-23; 42 more before).
  HUNTER: {
    1: { 0: 7350, 1: 76047, 3: 76047 },
    2: { 0: 9438, 1: 83211, 3: 83211 },
    5: { 0: 10482, 1: 92502, 3: 92502 },
    9: { 0: 10650, 1: 97935, 3: 97935 },
  },
};

/** One runner standing, in armour, as soldier() draws it, by role name (ROLE) and level of detail. */
export const RUNNERS: Record<string, Record<number, number>> = {
  MARINE: { 0: 8598, 1: 36831, 3: 136797 },
  // The archer's outfit (2026-12-25; 9912, 47658 and 148818 before).
  NINJA: { 0: 9525, 1: 43821, 3: 127800 },
  ASTRONAUT: { 0: 8598, 1: 36831, 3: 136797 },
  // XENO: faceted, knuckled toes apart with longer nails (2026-12-11), out of the foot's one faceted
  // skin (2026-12-12; 10710, 88572 and 246288 before both).
  // The rectus as two smooth columns out of the skin instead of six tubes (2026-12-12; 88944 and
  // 244056 before).
  // The pelvis' front one skin (2026-12-12): its tubes and plate gone, rings added round it and
  // in the thighs' tops (91140 and 249276 before).
  // The plate over the lower belly back and the spikes at the thighs' sides gone (2026-12-12;
  // 90420 and 248820 before).
  // The arm's top closed under its deltoid, one ring more (2026-12-13; 10374, 90588 and 249396
  // before).
  // Finer tubes and more of them under its dome, up its neck and on its cheeks (2026-12-13; 90756
  // and 249708 before; far unchanged).
  // The forearms' windows and blades gone (2026-12-13; 95844 and 265920 before).
  // The floating ribs gone, the rectus and the obliques one sheet in the skin (2026-12-13; 10422,
  // 93540 and 260700 before).
  // The striated tube down the forearms' back gone (2026-12-14; 92364 and 259728 before).
  XENO: { 0: 9846, 1: 91980, 3: 259152 },
  // A man's shoulders and arms (the user, 2026-12-23): four rings more down each arm for the muscles,
  // and the net cut over them (10512 and 84162 before).
  // The helmet closed round the back of his head, a jaw lining (2026-12-25; 10566 and 97323 before).
  // His upper arms round, 22 sides for the marine's 10, and the shoulder's cap finer (2026-12-25;
  // 10530 and 93258 before).
  HUNTER: { 0: 10650, 1: 97935, 3: 97935 },
};

/**
 * Survival's creatures by level of detail, measured 2026-12-13: a crawler standing (its own finest
 * level is 2, src/client/survival/horde.ts), and a zombie of each class with the crawler on its head, at the
 * level drawn with the body's.
 */
export const CRAWLER: Record<number, number> = { 0: 2280, 1: 4842, 2: 10932 };
export const ZOMBIES: Record<string, Record<number, number>> = {
  MARINE: { 0: 12042, 1: 43707, 3: 151401 },
  // The archer's outfit (2026-12-25; 13356, 54534 and 163422 before).
  NINJA: { 0: 12969, 1: 50697, 3: 142404 },
  ASTRONAUT: { 0: 12042, 1: 43707, 3: 151401 },
  HUNTER: { 0: 14094, 1: 103251, 3: 109599 },
};
