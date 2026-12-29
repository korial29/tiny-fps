// Test helper: small caves (caves/), a straight way north over a 100 m slab at y = 1 under a ceiling at 9 m:
// a part's zone every 10 m, the finds on the way, the exit at its end. No ambush nor scene unless given.
import { LAND } from '../src/shared/caves/data';
import type { Ambush, CavesDef, EggWall, Lair, Vec3, Zone } from '../src/shared/caves/types';
import { ROLE } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import { readyCaves } from '../src/shared/room/caves/ready';
import type { Player } from '../src/shared/room/shared';
import { TEX } from '../src/shared/types';
import type { Rules } from '../src/shared/types';
import { setWeak } from '../src/shared/weak';
import { BLOWS } from '../src/shared/weak/data';
import type { Brush, Spawn, World, WorldDef } from '../src/shared/world';
import { ARENA, input, peer } from './room';
import type { Peer } from './room';

// Some of the tests make a room while their file is collected, before the setup's load (test/gen.ts).
readyCaves();

const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });
/** The slab across, 9.5 m from `z` on. */
export const across = (z: number): Zone => ({ min: [-50, 0, z], max: [50, 5, z + 9.5] });
const back = (z: number): Spawn => [0, 1, z, 0];

export const CAVES: CavesDef = {
  parts: [
    { back: back(40), goal: [0, 1, 34] },
    { enter: across(20), back: back(27), goal: [0, 1, 20] },
    { enter: across(10), back: back(17), goal: [0, 1, 10] },
    { enter: across(0), back: back(7), goal: [0, 1, 0] },
    { enter: across(-10), back: back(-3), goal: [0, 1, -10] },
    { enter: { min: [-50, 0, -50], max: [50, 5, -10.5] }, back: back(-13), goal: [0, 1, -46] },
  ],
  finds: [
    { kind: 'first', at: [0, 1, 34], yaw: 0 },
    { kind: 'ammo', at: [0, 1, 15], yaw: 0 },
    { kind: 'health', at: [0, 1, 11], yaw: 0 },
    { kind: 'second', at: [0, 1, 2], yaw: 0 },
  ],
  ambushes: [],
  scenes: [],
  ship: { at: [0, 1, -60], yaw: 0 },
  call: across(-10),
  exit: { min: [-4, 0, -49], max: [4, 5, -45] },
};

export const cavesWorld = (over: Partial<CavesDef> = {}): WorldDef => ({
  ...ARENA,
  brushes: [
    box([-50, -5, -50], [50, 1, 50]),
    box([-50, 9, -50], [50, 10, 50]),
    // A wall in the east, for its lairs.
    box([46, 1, -50], [47, 9, 50]),
  ],
  teams: [
    { base: [0, 1, 40], spawns: [[10, 1, 45, 0]] },
    { base: [-40, 1, -40], spawns: [[-40, 1, -40, 0]] },
  ],
  caves: { ...CAVES, ...over },
});

/** Lairs along the east side, out of the way. */
export const LAIRS: Lair[] = [
  { at: [40, 1, 40], yaw: 0, on: 'floor' },
  { at: [40, 1, 30], yaw: 0, on: 'floor' },
];

/** An ambush of the first part, sprung by its zone round z = 30. */
export const ambush = (over: Partial<Ambush> = {}): Ambush => ({
  part: 0,
  on: { min: [-50, 0, 29.6], max: [50, 5, 32] },
  kind: 'xeno',
  count: 3,
  every: 0,
  lairs: LAIRS,
  ...over,
});

/** A world of the caves whose wall of eggs is down, as he leaves it. */
export const cleared = (w: World): World => {
  w.weak?.forEach((_, k) => setWeak(w, k, BLOWS.egg, true));
  return w;
};

/** A wall of two eggs across the way at z = 20 to 21, the passage's gate the whole slab wide. */
export const eggs = (part: EggWall['part'], z = 20): EggWall => ({
  part,
  gate: { min: [-50, 1, z], max: [50, 6, z + 1] },
  eggs: [-1, 0].map(x => ({ kind: 'egg', min: [x, 1, z + 0.5], max: [x + 1, 2.5, z + 1.5] })),
});

/** The caves with a person of class `role` in, joined as a colonel. */
export const caves = (
  over: Partial<CavesDef> = {},
  role: number = ROLE.MARINE,
  rules: Partial<Rules> = {},
  awake = true,
): { room: Room; conn: Peer; man: Player } => {
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, ...rules },
    cavesWorld(over),
  );
  const conn = peer();
  room.connect(conn);
  room.receive(
    conn,
    JSON.stringify({ t: 'join', name: 'a', role, rank: 9, perks: ['landfall', 'highline'] }),
  );
  // He is at play already, unless told: the room waits for his first move (room/caves.ts waits()).
  room.ctf.caves!.awake = awake;
  return { room, conn, man: room.humans()[0] };
};

let seq = 1;
/** One step of his, standing still or with `keys`. */
export const act = (room: Room, man: Player, keys = 0): void => {
  seq = (seq + 1) & 0xffff;
  room.receive(man.conn, input(seq, keys, man.state.yaw));
  room.tick();
};
/** He is put `z` along the way and takes a step there. */
export const walk = (room: Room, man: Player, z: number): void => {
  Object.assign(man.state, { x: 0, y: 1, z, vx: 0, vy: 0, vz: 0 });
  act(room, man);
};
/** He lies until he is back. */
export const lie = (room: Room, man: Player): void => {
  for (let k = 0; man.state.down && k < 1200; k++) {
    act(room, man);
  }
};
export const die = (room: Room, man: Player): void => {
  room.harm(man, Infinity);
  lie(room, man);
};
/** The ship called long enough ago: its ramp is down. */
export const landed = (room: Room): void => {
  Object.assign(room.world.caves!, { called: true, came: LAND.OPEN });
};
