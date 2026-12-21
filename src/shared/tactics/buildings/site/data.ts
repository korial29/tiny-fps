// The buildings on a generated Highline (lot 3, 2026-12-20, the main session: every variant's
// three points carry their buildings, placed from its own layout). Each building is moved whole
// from Highline's frame (../data.ts), turned by quarter turns about its pivot (the floor under its
// point): A on red's half, C as far from blue's landing zone on blue's, B on the centre line,
// turned 0 or a half turn so it stays its own mirror. The generator stands there without the dais
// and the canopy it hangs from on Highline (plant.ts `site`), on an orange mat of the map's.
import { DAIS, GENSET, MAT, PAD_AT, PLANT_AT, RELAY_AT, ROOF } from '../data';
import type { Box } from '../data';

type Vec3 = [number, number, number];
/** Metres by side of a building's own frame: -x, +x, -z, +z. */
export type Sides = [number, number, number, number];

/** Each building's pivot in its local frame (Highline's): the floor under its point. */
export const PIVOTS: Vec3[] = [
  [RELAY_AT[0], ROOF, RELAY_AT[2]],
  [PLANT_AT[0], DAIS, PLANT_AT[2]],
  [PAD_AT[0], ROOF, PAD_AT[2]],
];

/**
 * The mat under the switchgear and the point off the dais: Highline's (layout.ts centre: x 38..50,
 * z 116..124, 0.1 thick) cut to the switchgear's end, so that B fits the variants' plazas.
 */
export const MAT_PAD: Box = [
  [44.6, DAIS, 116],
  [50.4, MAT, 124],
];
/** The genset whole on the floor (Highline's hangs its far end over the plaza). */
export const GENSET_FLAT: Box = GENSET;

/**
 * A building's form on a variant: `env` what its mesh fills, local (site.test.ts checks the mesh's
 * vertices lie in it); `floor` the metres round it, by side, over a floor of the pivot's height
 * (no edge, no step); `clear` the metres round it no brush comes in; `up` its point's middle over
 * the pivot. A walk round on the sides a body goes (A's point and its hut's end, B's point end and
 * its long sides, C's steps); its back to a parapet on the others (A's mast and the hut's back, B's
 * stacks' end, C's deck's sides).
 */
export interface Form {
  env: Box;
  floor: Sides;
  clear: Sides;
  up: number;
}

/**
 * The forms of each building, the first tried first: A whole; B with its switchgear on the mat, else
 * the genset alone, its point on the floor at its end; C with its fuel tank, else without it.
 */
export const FORMS: Form[][] = [
  [
    {
      env: [
        [47.7, ROOF, 176.2],
        [58.9, 37.3, 180.9],
      ],
      floor: [1.2, 0.5, 1.5, 0.5],
      clear: [0.8, 0.2, 0.8, 0.2],
      up: 0,
    },
  ],
  [
    {
      env: [
        [44.5, DAIS, 115.9],
        [59.6, 25.3, 124.1],
      ],
      floor: [1.5, 0.5, 1.2, 1.2],
      clear: [0.8, 0.2, 0.8, 0.8],
      up: MAT - DAIS,
    },
    {
      env: [
        [48, DAIS, 117.9],
        [59.6, 25.3, 122.1],
      ],
      floor: [1.5, 0.5, 1.2, 1.2],
      clear: [0.8, 0.2, 0.8, 0.8],
      up: 0,
    },
  ],
  [
    {
      env: [
        [46.9, ROOF, 59],
        [58.2, 25.4, 73],
      ],
      floor: [0.5, 0.5, 1.5, 1.5],
      clear: [0.2, 0.2, 1, 1],
      up: PAD_AT[1] - ROOF,
    },
    {
      env: [
        [46.9, ROOF, 59],
        [55.2, 25.4, 73],
      ],
      floor: [0.5, 0.5, 1.5, 1.5],
      clear: [0.2, 0.2, 1, 1],
      up: PAD_AT[1] - ROOF,
    },
  ],
];

/** Metres kept from a route leg's line within its height (the bots' crossings, routes.ts), and from a pick-up, a rack or a spawn. */
export const [SITE_LANE, SITE_ITEM] = [1.2, 2];
/**
 * A's spot along red's base-to-blue's line (Highline's relay stands at 0.23 of it): the share
 * aimed at, and the shares it may take. C on blue's half, as far from blue's landing zone as A from
 * red's (in plan within EVEN metres, a first cut before the nav times FAIR_TIME weighs) and within
 * SHIFT across x of A's mirror, nearest it.
 */
export const [AIM, AIM_FROM, AIM_TO] = [0.27, 0.15, 0.42];
export const [EVEN, SHIFT] = [10, 16];
/**
 * The most a side's nav time to a point may differ from the other side's to its twin (red to A
 * against blue to C, red to C against blue to A, both to B), in shares of the longer or SLACK
 * seconds, whichever is more (A and C stand 3 to 5 s from their landing zones, where a share
 * alone asks for a metre or two; SLACK is under a tenth of the 8 s capture); under
 * site.test.ts's 0.12 and 0.75 s. TRIES: C's spots timed for each A before the next A; FINALS: whole sites
 * timed again with the buildings standing before the variant goes without them.
 */
export const [FAIR_TIME, SLACK, TRIES, FINALS] = [0.1, 0.6, 30, 6];
/** Metres between two spots the search tries. */
export const SITE_STEP = 0.5;
/** Metres of level floor, clear of brushes, round a pick-up moved (test/pickups.ts: EDGE 1, PACK_R). */
export const PICK_ROOM = 1.3;
/**
 * A moved pick-up's or rack's metres to the next one, any height (test/pickups.ts: packs 4 PACK_R
 * apart, racks 2 RACK_R), and to the edge of the top it stands on (its EDGE).
 */
export const [PICK_GAP, EDGE] = [3.8, 1];
/**
 * A prop a building may take the place of (ground.ts propsOf(): the crates, huts and screens of
 * gen/highline/place.ts, a terrace of tiers.ts with its deck): PROP_H high at most, PROP_SIDE
 * across, taken from both halves, its twin with it, so that the map stays its own mirror.
 */
export const [PROP_H, PROP_SIDE] = [5, 9.5];
/**
 * Metres a pick-up or a rack by a building may move (search.ts movesOf(): with its twin, the map
 * its own mirror; one of the centre line anywhere along it), and the placements of B and of A
 * with C the search weighs, nearest their aims first.
 */
export const [PICK_MOVE, PAIRS] = [20, 8];
/**
 * The slabs on a map with relief (relief.ts, lot 4, 2026-12-20: Tranquility's crater floor): the
 * most a slab's top stands over the lowest ground at its edge (a step under STEP_H 0.5), how deep
 * it goes under that ground, a deck's depth across the rille (the generated moon's bridges', 1.5),
 * how far the deck rests on each lip, the metres it keeps from any brush, and the metres a parked
 * rover asks on top of SITE_ITEM.
 */
export const [SLAB_STEP, SLAB_SINK, DECK_DEPTH, DECK_BEAR, SLAB_GAP, ROVER_ROOM] = [
  0.4, 0.3, 1.5, 1, 0.5, 3,
];
/** The share of each lip's samples under a deck that has ground (the rest a notch it spans). */
export const DECK_HOLD = 0.5;
/**
 * Metres a slab's top stands over the highest ground under it: never level with the relief, whose
 * triangles would show through it (the first render, 2026-12-20).
 */
export const SLAB_LIFT = 0.1;
/** Metres between two spots the search tries on a relief (each weighs its slab's ground). */
export const RELIEF_STEP = 1;
/**
 * On a map with a sea (Landfall's generated variants, lot 5, 2026-12-20, the main session: no
 * building, point or landing zone in the water nor at its edge): the metres the ground under a slab
 * and SHORE metres round it stands over the water's surface at least (WorldDef.water, y 0; the
 * waterline's sand is at 0.1 or less).
 */
export const [DRY, SHORE] = [0.5, 4];
/**
 * On a map with a sea, the sand rises a metre in about 24 from the waterline to the trees (docs/
 * BEACH.md, Frame), more than a slab's SLAB_STEP across a building (lot 5, 2026-12-20): a slab
 * stands with up to STEPS steps round it, each TREAD metres wide and SLAB_STEP lower than the one
 * above (relief.ts slabOf()), so that its top may stand (STEPS + 1) SLAB_STEP over the lowest sand.
 */
export const [STEPS, TREAD] = [3, 1];
/** Metres a step stays in from the slab's face on a side it does not step down (no face against face). */
export const INSET = 0.05;
/**
 * The field's debris a building may take the place of on a map with a sea, with its twin (ground.ts
 * debrisOf(), lot 5, 2026-12-20, the main session: as Highline's props): crates, containers, torn
 * panels and landing gear; none within CAMP_R metres of a base (the camps' own).
 */
export const DEBRIS = ['crate', 'container', 'panel', 'gear'];
export const CAMP_R = 30;
/**
 * On a map with a sea, the most B's point may stand off the line between the bases (metres, a
 * metre at a time, nearest first): fairness is the nav's times from both landing zones (search.ts
 * evenIn()), not the geometry (lot 5, 2026-12-20, the main session). A and C likewise: C within
 * SEA_SHIFT across of A's mirror.
 */
export const [OFF_LINE, SEA_SHIFT] = [15, 40];
/** On a map with a sea, how many times PAIRS spots B is drawn on before its times sort them (search.ts). */
export const B_MORE = 6;
/** On a map with a sea, the sites weighed with their buildings standing at most (FINALS elsewhere). */
export const SEA_FINALS = 10;
/**
 * On a map with a sea, a point left bare when its building finds no room (search.ts, the main
 * session, 2026-12-20): dry sand BARE_R metres round it, moved inland a metre at a time, BARE_FAR at most.
 */
export const [BARE_R, BARE_FAR] = [5, 40];
/** Round its aim, how far across and along a bare point's spot is sought, on a grid of BARE_GRID metres (search.ts). */
export const [BARE_SHIFT, BARE_SLIDE, BARE_GRID] = [12, 6, 2];
