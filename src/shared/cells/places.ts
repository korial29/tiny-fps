// What the jails give to the rules: the infiltration's places (infiltration/types.ts FortDef), the guards' rounds,
// the two lamps, the grate; and the escape's (escape/types.ts EscapeDef), its steps, finds, gates and way out.
// Tested with the real physics and on the bots' mesh (cells.test.ts, ways.test.ts, stealth.test.ts).
import type { EscapeDef, Zone } from '../escape/types';
import { TOWERS as TOWER } from '../fort/data';
import { lampAt, towerTo } from '../fort/towers';
import type { FortDef, Searchlight } from '../infiltration/types';
import type { Spawn } from '../world';
import { AIR, ARMOURY, CAGE, FLOOR, GRATE, SHUTTLE, TOWERS, YARD } from './data';
import type { Vec3 } from './data';

const { cell: C, block: B, terrace: T, court: K } = FLOOR;
/** Points at one height. */
const flat = (y: number, ...at: [number, number][]): Vec3[] => at.map(([x, z]) => [x, y, z]);
/** Over a floor, from a little under it to over a jump. */
const zone = (x0: number, x1: number, y: number, z0: number, z1: number): Zone => ({
  min: [x0, y - 0.3, z0],
  max: [x1, y + 2.4, z1],
});

/** In his cell, facing the grate. */
const START: Spawn = [-27.6, C, 38.2, -Math.PI / 2];

/** The pools' radius and their ways over the yard, by tower: each over its half, so that the middle is dark in turn. */
const POOL_R = 3;
const SWEEPS: Vec3[][] = [
  flat(0, [23, -3], [18, 4], [11, 1.6], [4, 2.6]),
  flat(0, [2, 4], [-7, 2.6], [-13, 2], [-16.6, -6]),
];
const searchlights = TOWERS.map((t, k): Searchlight => {
  const [px, , pz] = towerTo(t)([0, TOWER.top, 0]);
  const [mx, , mz] = SWEEPS[k][1];
  return {
    at: lampAt(t),
    sweep: SWEEPS[k],
    r: POOL_R,
    post: [px, TOWER.top, pz, Math.atan2(px - mx, pz - mz)],
  };
});

export const PLACES: FortDef = {
  start: START,
  // No officer: nobody to post, nowhere to be got into.
  entries: [],
  posts: [],
  shelter: [-22.6, 0, -9.4],
  weak: [
    {
      kind: 'grate',
      min: [GRATE.x0, C, GRATE.z0],
      max: [GRATE.x1, C + GRATE.h, GRATE.z1],
    },
  ],
  searchlights,
  // Six rounds and two sentries: the infiltration's draw walks all six whatever the seed.
  rounds: [
    // The first met: his back to the drain's mouth, his eyes on the door.
    { points: flat(B, [-11, 28.6]), yaw: -Math.PI / 4, always: true },
    // The first to let by: up and down the corridor of the open cells.
    { points: flat(B, [-3.6, 23.5], [15, 23.5]), always: true },
    // At his table in the guardroom, his back to the room.
    { points: flat(B, [21, 28.6]), yaw: Math.PI, always: true },
    // The yard's east half.
    { points: flat(0, [23.4, -6], [11, -6], [10.4, 3.6], [23.4, 3.8]), always: true },
    // Its west half.
    { points: flat(0, [2, -8], [-0.6, 3.8], [-12.6, 3.8], [-12.6, -9]), always: true },
    // Before the armoury's door.
    { points: flat(0, [-17.8, 4.4], [-17.8, -12.6]), always: true },
  ],
};

const [door0, door1] = ARMOURY.door;
const mid = (door0 + door1) / 2;

/** The weapons, each in the middle of the one opening that leads on (PACK_R reaches over all of it). */
const FIRST: Vec3 = [(CAGE.x0 + CAGE.x1) / 2, B, (CAGE.gap[0] + CAGE.gap[1]) / 2];
const SECOND: Vec3 = [(ARMOURY.part[0] + ARMOURY.part[1]) / 2, 0, mid];

const { ramp, hold } = SHUTTLE;
const room = AIR.guardroom;

export const ESCAPE: EscapeDef = {
  steps: [
    // CELL: the grate.
    { back: START, goal: [GRATE.x1, C + 0.5, (GRATE.z0 + GRATE.z1) / 2] },
    // SEWER: from the drain on; back in the sump, where he can stand, over the first guard's hall.
    {
      enter: zone(-23.6, -18, C, GRATE.z0, GRATE.z1),
      back: [-14.4, C, 38, 0],
      goal: [AIR.way[0], B, 23.5],
    },
    // POST: behind the lockers by the guardroom's door.
    {
      enter: zone(room[0], CAGE.x0, B, room[4], room[5]),
      back: [19.4, B, 20.8, Math.PI],
      goal: FIRST,
    },
    // YARD: the stair's head.
    {
      enter: zone(25.5, 30.5, 0, 8.5, 14),
      back: [26.1, 0, 11.4, -0.36],
      goal: [ARMOURY.out[1], 0, mid],
    },
    // ARMOURY: before the partition; back behind the rack.
    {
      enter: zone(ARMOURY.part[1], ARMOURY.in[1], 0, YARD[4], ARMOURY.in[5]),
      back: [-22, 0, -14.4, Math.PI],
      goal: SECOND,
    },
    // FLIGHT: past the second weapon; back before the way out.
    {
      enter: zone(YARD[0], ARMOURY.part[0], 0, YARD[4], ARMOURY.in[5]),
      back: [-28.2, 0, -13.4, 0],
      goal: [(ramp.x0 + ramp.x1) / 2, T, ramp.z0 + 2 * ramp.tread],
    },
  ],
  finds: [
    { kind: 'first', at: FIRST },
    { kind: 'second', at: SECOND },
  ],
  gates: [
    // The turret at the ramparts' corner, the guards' room under the yard, the lodge on the terrace.
    [-28.4, 0, -48.6, Math.PI / 2],
    [-14.2, K, -13.2, -Math.PI / 2],
    [30, T, -24, Math.PI],
  ],
  exit: {
    min: [ramp.x0, T - 0.1, hold[4]],
    max: [ramp.x1, T + 3, ramp.z0 + 2 * ramp.tread],
  },
};

/** The blue side's spawns: where each guard's round starts, then the gates. */
export const GARRISON: Spawn[] = [
  ...PLACES.rounds.map(({ points: [[x, y, z]], yaw }): Spawn => [x, y, z, yaw ?? 0]),
  ...searchlights.map(l => l.post),
  ...ESCAPE.gates,
];
