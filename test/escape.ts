// Test helper: a small escape (escape/), a straight way north over a 100 m slab at y = 1. The cell is
// closed at z = 30 by a wall with a grate in it; then a step's zone every 10 m, the weapons on the way, the
// gates behind walls on both sides of the flight, the exit at its end. The guards are far east and look away.
import type { EscapeDef } from '../src/shared/escape/types';
import type { FortDef, Vec3 } from '../src/shared/infiltration/types';
import { ROLE } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import { TEX } from '../src/shared/types';
import type { Rules } from '../src/shared/types';
import type { Brush, Spawn, WorldDef } from '../src/shared/world';
import { ARENA, peer } from './room';
import type { Peer } from './room';

const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });
/** The slab across, from `z` 10 m on. */
const zone = (z: number) => ({ min: [-50, 0, z] as Vec3, max: [50, 5, z + 9.5] as Vec3 });
const back = (z: number): Spawn => [0, 1, z, 0];

export const ESCAPE: EscapeDef = {
  steps: [
    { back: back(40), goal: [41, 1, 30] },
    { enter: zone(20), back: back(27), goal: [0, 1, 20] },
    { enter: zone(10), back: back(17), goal: [0, 1, 12] },
    { enter: zone(0), back: back(7), goal: [0, 1, 0] },
    { enter: zone(-10), back: back(-3), goal: [0, 1, -8] },
    { enter: { min: [-50, 0, -50], max: [50, 5, -10.5] }, back: back(-13), goal: [0, 1, -46] },
  ],
  finds: [
    { kind: 'first', at: [0, 1, 12] },
    { kind: 'second', at: [0, 1, -8] },
  ],
  gates: [
    [30, 1, -20, 0],
    [-30, 1, -20, 0],
  ],
  exit: { min: [-4, 0, -49], max: [4, 5, -45] },
};

/** No officer's post, five rounds, a searchlight far from the way, the cell's grate. */
export const ESCAPE_FORT: FortDef = {
  start: back(40),
  entries: [],
  posts: [],
  shelter: [45, 1, 45],
  rounds: [0, 1, 2, 3, 4].map(k => ({ points: [[46, 1, 40 - k * 4]], yaw: -Math.PI / 2 })),
  searchlights: [{ at: [46, 9, 0], sweep: [[46, 1, 5]], r: 2, post: [46, 1, 0, -Math.PI / 2] }],
  weak: [{ kind: 'grate', min: [-1, 1, 29.8], max: [1, 2.6, 30.2] }],
};

export const ESCAPE_WORLD: WorldDef = {
  ...ARENA,
  brushes: [
    box([-50, -5, -50], [50, 1, 50]),
    box([-50, 1, 29.8], [-1, 6, 30.2]),
    box([1, 1, 29.8], [50, 6, 30.2]),
    box([-1, 2.6, 29.8], [1, 6, 30.2]),
    box([20, 1, -30], [21, 6, -12]),
    box([-21, 1, -30], [-20, 6, -12]),
  ],
  teams: [
    { base: [0, 1, 40], spawns: [[10, 1, 45, 0]] },
    { base: [0, 1, -46], spawns: [[45, 1, -46, 0]] },
  ],
  fort: ESCAPE_FORT,
  escape: ESCAPE,
};

/** The escape on ESCAPE_WORLD with a person of class `role` in, joined as a colonel. */
export const escape = (
  role: number = ROLE.MARINE,
  rules: Partial<Rules> = {},
  awake = true,
): { room: Room; conn: Peer; man: Player; blue: Player[] } => {
  const room = new Room(
    {
      mode: 'assassination',
      infiltration: true,
      escape: true,
      ranked: true,
      maxPlayers: 16,
      ...rules,
    },
    ESCAPE_WORLD,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(
    conn,
    JSON.stringify({ t: 'join', name: 'a', role, rank: 9, perks: ['landfall', 'highline'] }),
  );
  // He is at play already, unless told: the room waits for his first move (room/escape.ts waits()).
  room.ctf.escape!.awake = awake;
  const all = room.players().sort((a, b) => a.since - b.since);
  return { room, conn, man: all[0], blue: all.slice(1) };
};
