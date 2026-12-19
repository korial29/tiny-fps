// The Dictator's palace (palace/): the throne arena of the conquest's final fight (boss/, the user,
// 2026-12-19: "a new throne room"; he watches from his throne while his guards attack in waves,
// comes down to fight with the saber, then falls back to his bunker and fires rockets). An open-air
// hall on top of his volcano, ringed by stands with his crowd. Its numbers, in metres, y up, the
// floor's top at 0; x across the hall (west -, east +), z along it: red comes in at the south
// (+z) and faces north (-z, yaw 0) to the throne. Mirrored east to west alone: a boss arena, not a
// two-team map (the main session's brief, 2026-12-19). docs/PALACE.md has the plan.
/** A point, metres. */
export type Vec3 = [number, number, number];

/** The map's key in mapOf() (maps.ts ARENAS) and the boss mode's map (boss/data.ts BOSS_MAP). */
export const PALACE_KEY = 'palace';

/** The hall inside its bounding walls: x within ±HALL.half, z from HALL.north to HALL.south. */
export const HALL = { half: 26, north: -44, south: 35 } as const;

/**
 * The bounding walls' top: the stands (client/palace/stands.ts) start over it. Sheer (Brush.sheer):
 * no body gets over, shots and rockets fly over it into the crowd.
 */
export const BOUND_TOP = 6;

/**
 * The side galleries (east, west mirrored): a walk TOP over the floor against the bounding wall,
 * caught as a ledge from the floor (a jump puts the feet 1.2 m up: 1 m under the edge, within
 * GRAB_MIN to GRAB_MAX), or climbed by the stairs at its south end, STEP a step (under STEP_H).
 * Its north end comes within LEAP of the guards' rostrum (ROSTRUM).
 */
export const GALLERY = { x: 19, top: 2.2, north: -26, south: 21, step: 0.44 } as const;

/**
 * The gallery's parapet: blocks along its inner edge, PARAPET.h over its walk (a waist's cover to
 * a runner up there; vaulted over from the walk, under VAULT_HIGH), with gaps to drop or leap.
 * Each [z0, z1].
 */
export const PARAPET = {
  depth: 0.5,
  h: 1,
  runs: [
    [-24, -19],
    [-15, -10],
    [-6, -1],
    [3, 8],
    [12, 17],
  ] as [number, number][],
};

/**
 * The bunker (phase 3): a squat fortified block against the throne's tower, its floor the hall's
 * (the user, 2026-12-19: "a real fortified bunker, massive, thick sloped walls, a heavy roof slab,
 * clear firing slits, read from red's spawn as the place he falls back to"; then "taller, more
 * enclosed, dark heavy concrete, a steeper glacis that reads as armour, detached from the tower").
 * Walls `thick` to `wall` high under a slab to `roof`, `brim` proud of the side walls and `lip` of
 * the front; the slab stops `setback` short of the tower, a lower step there (to `wall` + 0.4)
 * breaking the bunker from the tower. A firing slit across its front from `slit[0]` to `slit[1]`
 * high, between two piers `pier` from its middle; a door in each side wall `door` (z) by `doorH`
 * high; a hatch in the slab over the Dictator, `hatch` (x and z half sizes round his place). A
 * glacis of concrete leans on its front and its sides before the doors, `glacis.foot` out at the
 * floor up to the slit's sill (45°); under it two steps a body walks up (under STEP_H each), drawn
 * as the slope. Its roof is a ledge from the glacis's top step (a jump's feet 2.1 m up reach it),
 * or a jump from the guards' rostrums.
 */
export const BUNKER = {
  half: 8,
  front: -22,
  back: -30,
  wall: 3.2,
  roof: 4.4,
  brim: 0.5,
  lip: 0,
  setback: 1.5,
  thick: 1.2,
  slit: [1.2, 2] as [number, number],
  pier: 5.5,
  door: [-29, -27] as [number, number],
  doorH: 2.2,
  hatch: [1.5, 1.5] as [number, number],
  glacis: { foot: 1.2, steps: [0.45, 0.85], from: -26.5 },
};

/**
 * The throne's tower behind the bunker: `half` wide, from the bunker's back to the north wall,
 * `top` high: 6.8 m over the bunker's roof, out of any reach from it (a jump, a double jump and a
 * ledge's reach make 4.5 m), its sides slick to the chain. On it the throne, `seat` metres back
 * from its front, faces the hall.
 */
export const TOWER = { half: 6, top: 10, seat: 2 } as const;

/**
 * The throne's backdrop on the tower (the user, 2026-12-19: the throne must dominate the hall in
 * phase 1, seen from the whole floor): a steel screen `half` wide from `z0` to `z1`, from the
 * tower's top up to `top`, his great sun on its face (client/palace/throne.ts). Solid: shots stop
 * on it; out of reach like the tower under it.
 */
export const SCREEN = { half: 6, z0: -38, z1: -36.5, top: 28 } as const;

/**
 * The guards' rostrums (east, west mirrored) north of the hall, between the gallery's end and the
 * bunker: a block `top` high, from `x` to `x + w`, `z` to `z + d`. A runner reaches it from the
 * gallery's end (a run's jump over 3.5 m, 0.4 m up) and leaps on to the bunker's roof (3 m over,
 * 0.6 m up); from the floor it is a ledge.
 */
export const ROSTRUM = { x: 11, w: 4.5, z: -28, d: 4, top: 2.6 } as const;

/**
 * The columns round the duel's floor: a round plinth (`plinth` its radius, `base` high, vaulted
 * onto; three ghost boxes inscribed in it, the drawn plinth stands for them) under a shaft
 * (`shaft` half size, to `top`) the drawn fluted column (client/palace/hall.ts) stands round.
 * Mirrored east to west. Round, not square (the user, 2026-12-19: no bare boxes).
 */
export const COLUMNS = {
  at: [
    [9, -10],
    [9, 8],
  ] as [number, number][],
  plinth: 1.25,
  base: 1,
  shaft: 0.6,
  top: 9,
};

/**
 * Low cover on the floor, drawn as slabs with round ends and a rounded top (client/palace/dress.ts;
 * the user, 2026-12-19: no bare boxes), over three ghost boxes inscribed in that plan, a waist high (vaulted over at a run: under VAULT_HIGH, at most
 * VAULT_DEPTH deep), each [x0, x1, z0, z1]: across the hall before red's steps and before the
 * bunker, along the side aisles, and by the bunker's flanks against its rockets. The east ones
 * are mirrored west; those across the middle are whole.
 */
export const COVER = {
  h: 1,
  middle: [
    [-3.5, 3.5, 13.6, 14.4],
    [-3.5, 3.5, -16.4, -15.6],
  ] as [number, number, number, number][],
  east: [
    [14.6, 15.4, -3, 3],
    [10, 13, -19.4, -18.6],
  ] as [number, number, number, number][],
};

/**
 * Red's terrace at the south door: `top` high from `z` to the south wall, `half` wide, two steps
 * (`step` high each, 1 m deep) down to the floor. Red's spawns and racks stand on it.
 */
export const TERRACE = { half: 11, z: 27, top: 1.2, step: 0.4 } as const;

/** The kill floor: nothing to fall into in the hall; a body thrown past its walls stops at them. */
export const KILL = -6;

/**
 * Where the Dictator stands in each phase (boss/data.ts Lair): on his throne atop the tower; on
 * the floor 3 m north of the middle; in his bunker under the hatch, 5 m behind the slit. He faces
 * south (yaw π), toward red. The spots are tested standing over a floor (palace.test.ts).
 */
export const SPOTS = {
  throne: [0, TOWER.top, BUNKER.back - TOWER.seat] as Vec3,
  arena: [0, 0, -3] as Vec3,
  bunker: [0, 0, -27] as Vec3,
};
