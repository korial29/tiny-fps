// Test helper: a small fort for the infiltration's tests (infiltration/). A 100 m slab at y = 1; the
// player starts south, outside; a wall 4 m high along z = 20 with a gate at its middle, and one
// inside at x = 0 from z = -30 to 10. Guards walk or stand north of it.
import { ROLE } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import type { FortDef, Round, Vec3 } from '../src/shared/infiltration/types';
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

/** An infiltration on FORT_WORLD with the player in: marines all, or `rules`. */
export const infiltrate = (
  rules: Partial<Rules> = {},
): { room: Room; conn: Peer; man: Player; blue: Player[] } => {
  const room = new Room(
    {
      mode: 'assassination',
      infiltration: true,
      botRoles: { foes: [ROLE.MARINE] },
      seed: 7,
      ...rules,
    },
    FORT_WORLD,
  );
  const conn = join(room);
  const all = room.players().sort((a, b) => a.since - b.since);
  return { room, conn, man: all[0], blue: all.slice(1) };
};

/** `p` put standing still at `at`, looking along `yaw`. */
export const put = (p: Player, at: Vec3, yaw = 0): void => {
  Object.assign(p.state, { x: at[0], y: at[1], z: at[2], yaw, vx: 0, vy: 0, vz: 0, ground: true });
};
