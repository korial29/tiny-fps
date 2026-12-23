// How far from the eye Landfall's undergrowth and palms are drawn (render/ground.ts and
// render/instanced/ read them from the scenery's layers, landfall/scenery.ts).

/** Metres a tile of Decor.grass spans: the runs it is culled by. */
export const GRASS_TILE = 16;
/** Metres from the eye within which a tile of Decor.grass is drawn. */
export const GRASS_REACH = 20;
/** Metres from the eye within which a tile of its far shapes (Decor.grassFar) is drawn. */
export const GRASS_FAR = 60;

/** Metres from the eye within which a palm is drawn finely (and casts a shadow); cheaply past it (instances/cull.ts). */
export const GROVE_NEAR = 20;
/** Metres past which no palm is drawn: the far end of the beach, the hills behind standing for the forest there. */
export const GROVE_FAR = 100;

/**
 * Metres within which the landing's dune (docs/ASSAULT.md) still shows its palms and its ferns'
 * stand-ins (Decor.grassDistant): its far crest from the barges out at sea, 120 to 190 m off (the
 * main session, 2026-12-22: the dune read bare from the sea past GROVE_FAR and GRASS_FAR).
 */
export const DUNE_FAR = 200;

/** Metres within which an open tactics map shows its palms: all of it from the commander's height (the user, 2026-12-22). */
export const CLEARING_FAR = 340;
