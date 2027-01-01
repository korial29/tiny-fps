// Test helper: a tiny insurgent city for the uprising's tests (uprising/). A 100 m slab at y = 1: the garrison
// south, the leader's hall in the middle, shut on the square by its gate, a relay west, north and east, each with
// a wall behind which its rebels come back.
import { ROLE } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import type { Vec3 } from '../src/shared/infiltration/types';
import { TEX } from '../src/shared/types';
import type { Rules } from '../src/shared/types';
import type { Relay, RevoltDef } from '../src/shared/uprising/types';
import type { Brush, WorldDef } from '../src/shared/world';
import { ARENA, join } from './room';
import type { Peer } from './room';

const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });

/** A relay at (x, z): its posts south of it, its spawns behind the wall 8 m north of it. */
const relay = (x: number, z: number): Relay => ({
  // The kind is the rules' to say (weak/state.ts).
  box: { kind: 'wall', min: [x - 0.5, 1, z - 0.5], max: [x + 0.5, 2.6, z + 0.5] },
  mast: [x, 12, z],
  spawns: [-3, 0, 3].map(d => [x + d, 1, z - 11, Math.PI]),
  posts: [-4, 0, 4, 8].map(d => [x + d, 1, z + 5, Math.PI]),
});
const wallOf = (x: number, z: number) => box([x - 8, 1, z - 9], [x + 8, 6, z - 8]);

export const REVOLT: RevoltDef = {
  start: [0, 1, 46, 0],
  relays: [relay(-34, 0), relay(0, -30), relay(34, 0)],
  gate: { kind: 'wall', min: [-2, 1, 9.5], max: [2, 5, 10.5] },
  leader: [0, 1, 5, Math.PI],
  square: [0, 1, 18],
};

export const REVOLT_WORLD: WorldDef = {
  ...ARENA,
  brushes: [
    box([-50, -5, -50], [50, 1, 50]),
    wallOf(-34, 0),
    wallOf(0, -30),
    wallOf(34, 0),
    // The hall: its back, its sides, its front beside the gate.
    box([-6, 1, -0.5], [6, 5, 0.5]),
    box([-6, 1, 0.5], [-5, 5, 10.5]),
    box([5, 1, 0.5], [6, 5, 10.5]),
    box([-5, 1, 9.5], [-2, 5, 10.5]),
    box([2, 1, 9.5], [5, 5, 10.5]),
  ],
  teams: [
    { base: [0, 1, 46], spawns: [[10, 1, 46, 0]] },
    { base: [0, 1, 5], spawns: [[0, 1, 5, 0]] },
  ],
  revolt: REVOLT,
};

/** An uprising on REVOLT_WORLD with the player in; `blue` is the leader, then the rebels, three a quarter. */
export const revolt = (
  rules: Partial<Rules> = {},
): { room: Room; conn: Peer; man: Player; blue: Player[] } => {
  const room = new Room(
    {
      mode: 'assassination',
      uprising: true,
      botRoles: { foes: [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER] },
      ...rules,
    },
    REVOLT_WORLD,
  );
  const conn = join(room);
  const all = room.players().sort((a, b) => a.since - b.since);
  return { room, conn, man: all[0], blue: all.slice(1) };
};
