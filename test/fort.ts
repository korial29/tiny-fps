// Test helper: a small fort for the infiltration's tests (infiltration/). A 100 m slab at y = 1; the
// player starts south, outside; a wall 4 m high along z = 20 with a gate at its middle, and one
// inside at x = 0 from z = -30 to 10. Guards walk or stand north of it.
import { ROLE } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import type { FortDef, Round, Vec3, Weak } from '../src/shared/infiltration/types';
import { TEX } from '../src/shared/types';
import type { Rules } from '../src/shared/types';
import type { Brush, Spawn, WorldDef } from '../src/shared/world';
import { ARENA, join } from './room';
import type { Peer } from './room';

const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });

/** Six two-point rounds, then six posts. */
const ROUNDS: Round[] = [
  ...[-40, -30, -20, 20, 30, 40].map((x): Round => ({
    points: [
      [x, 1, 12],
      [x, 1, -8],
    ],
  })),
  ...[-40, -30, -20, 20, 30, 40].map((x): Round => ({ points: [[x, 1, -15]], yaw: Math.PI })),
];

export const FORT: FortDef = {
  start: [0, 1, 45, 0],
  entries: [{ name: 'gate', from: [0, 1, 24], to: [0, 1, 16] }],
  posts: [
    [-15, 1, -40, Math.PI],
    [15, 1, -40, Math.PI],
  ],
  shelter: [0, 1, -44],
  rounds: ROUNDS,
};

const BLUE: Spawn[] = [[0, 1, -46, 0]];

export const FORT_WORLD: WorldDef = {
  ...ARENA,
  brushes: [
    box([-50, -5, -50], [50, 1, 50]),
    box([-50, 1, 19.5], [-3, 5, 20.5]),
    box([3, 1, 19.5], [50, 5, 20.5]),
    box([-0.5, 1, -30], [0.5, 5, 10]),
  ],
  teams: [
    { base: [0, 1, 45], spawns: [[10, 1, 45, 0]] },
    { base: [0, 1, -46], spawns: BLUE },
  ],
  fort: FORT,
};

/**
 * FORT_WORLD with three searchlights 8 m up, no tower under them: the first sweeps the east yard, the
 * second lights both sides of the south wall, the third the west yard. The sentries look north, away.
 */
export const LAMPS_WORLD: WorldDef = {
  ...FORT_WORLD,
  fort: {
    ...FORT,
    searchlights: [
      {
        at: [15, 9, -20],
        sweep: [
          [15, 1, 5],
          [27, 1, 5],
        ],
        r: 3,
        post: [46, 1, -46, 0],
      },
      { at: [25, 9, 0], sweep: [[25, 1, 20]], r: 3, post: [40, 1, -46, 0] },
      { at: [-25, 9, -20], sweep: [[-25, 1, 5]], r: 3, post: [-46, 1, -46, 0] },
    ],
  },
};

/** The weak spots of WEAK_WORLD, in the outer wall: a cracked wall, a window with its sill 0.9 m up, a low grate. */
export const WEAK: Weak[] = [
  { kind: 'wall', min: [20, 1, 19.5], max: [22, 3.5, 20.5] },
  { kind: 'window', min: [-22, 1.9, 19.5], max: [-20, 3.9, 20.5] },
  { kind: 'grate', min: [40, 1, 19.5], max: [42, 2.2, 20.5] },
];

/** FORT_WORLD with WEAK in its outer wall, beside the gate. */
export const WEAK_WORLD: WorldDef = {
  ...FORT_WORLD,
  brushes: [
    FORT_WORLD.brushes[0],
    box([-50, 1, 19.5], [-22, 5, 20.5]),
    box([-22, 1, 19.5], [-20, 1.9, 20.5]),
    box([-22, 3.9, 19.5], [-20, 5, 20.5]),
    box([-20, 1, 19.5], [-3, 5, 20.5]),
    box([3, 1, 19.5], [20, 5, 20.5]),
    box([20, 3.5, 19.5], [22, 5, 20.5]),
    box([22, 1, 19.5], [40, 5, 20.5]),
    box([40, 2.2, 19.5], [42, 5, 20.5]),
    box([42, 1, 19.5], [50, 5, 20.5]),
    FORT_WORLD.brushes[3],
  ],
  fort: { ...FORT, weak: WEAK },
};

/** An infiltration on FORT_WORLD (or `def`) with the player in: marines all, or `rules`. */
export const infiltrate = (
  rules: Partial<Rules> = {},
  def: WorldDef = FORT_WORLD,
): { room: Room; conn: Peer; man: Player; blue: Player[] } => {
  const room = new Room(
    {
      mode: 'assassination',
      infiltration: true,
      botRoles: { foes: [ROLE.MARINE] },
      seed: 7,
      ...rules,
    },
    def,
  );
  const conn = join(room);
  const all = room.players().sort((a, b) => a.since - b.since);
  return { room, conn, man: all[0], blue: all.slice(1) };
};

/** `p` put standing still at `at`, looking along `yaw`. */
export const put = (p: Player, at: Vec3, yaw = 0): void => {
  Object.assign(p.state, { x: at[0], y: at[1], z: at[2], yaw, vx: 0, vy: 0, vz: 0, ground: true });
};
