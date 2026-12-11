// The room of the tackle and bump tests (src/shared/tackle.test.ts, bump.test.ts): four players
// on a flat slab, and helpers to move them and send their inputs.
import { SNAP_EVERY } from '../src/shared/constants/core';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { encodeInput } from '../src/shared/protocol/input';
import { Room } from '../src/shared/room';
import { STILL } from '../src/shared/physics';
import { FLAG, TEX } from '../src/shared/types';
import type { Conn, PlayerState, Snapshot } from '../src/shared/types';
import type { Spawn, WorldDef } from '../src/shared/world';
import { duo } from './teams';

export const EAST = (3 * Math.PI) / 2;

export const SPAWNS: Spawn[] = [
  [4, 1, 4, EAST],
  [4, 1, 12, EAST],
  [8, 1, 8, EAST],
  [12, 1, 4, EAST],
];
/** A flat slab at y = 1 with the red base far to the west and the blue one far to the east. */
export const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { base: [-60, 1, 4], spawns: SPAWNS },
    { base: [60, 1, 4], spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 40, y, z, yaw]) },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

export type Peer = Conn & { bins: ArrayBuffer[] };

/**
 * Four players, who join in this order: Ann (id 0) and Cy (2) are red, Bob (1) and Dee (3) blue.
 * Nobody carries a flag, and everyone stands still on the slab.
 */
export const match = () => {
  const room = new Room({}, ARENA);
  const seqs = new Map<Peer, number>();
  const join = (name: string): Peer => {
    const c: Peer = { bins: [], send: d => typeof d !== 'string' && c.bins.push(d) };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name }));
    return c;
  };
  const [ann, bob, cy, dee] = ['Ann', 'Bob', 'Cy', 'Dee'].map(join);
  const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
  const api = {
    room,
    ann,
    bob,
    cy,
    dee,
    state,
    /** Stands the player at (x, z) on the slab, at rest, facing east. */
    put: (c: Peer, x: number, z = 0, over: Partial<PlayerState> = {}) =>
      Object.assign(state(c), STILL, { x, y: 1, z, vy: 0, yaw: EAST, ground: true }, over),
    /** The player carries the other team's flag. */
    carry: (c: Peer) => {
      const id = room['peers'].get(c)!.info.id;
      const team = room['peers'].get(c)!.info.team;
      room['ctf'].flags[1 - team] = { state: FLAG.CARRIED, by: id, x: 0, y: 0, z: 0, left: 0 };
    },
    ticks: (n: number) => {
      for (let k = 0; k < n; k++) {
        room.tick();
      }
    },
    /** Ticks on to an even one, so the view tick of the next input is a snapshot tick exactly. */
    even: () => {
      do {
        room.tick();
      } while (room['ticks'] % SNAP_EVERY);
      return room['ticks'];
    },
    /** One input of the player, seeing the others as they were at `view` (this tick by default). */
    send: (c: Peer, keys: number, view = room['ticks'], yaw = EAST) => {
      const seq = seqs.get(c) ?? 0;
      seqs.set(c, seq + 1);
      room.receive(c, encodeInput({ seq, keys, yaw, pitch: 0, view }));
    },
    snap: (c: Peer): Snapshot => decodeSnapshot(c.bins.at(-1)!)!,
    /** The flag of team `k`. */
    flag: (k: number) => room['ctf'].flags[k],
  };
  return api;
};

/** Sends the same input up to `n` times, until `stop` holds; returns whether it did. */
export const until = (stop: () => boolean, go: () => void, n = 20): boolean => {
  for (let k = 0; k < n && !stop(); k++) {
    go();
  }
  return stop();
};

/** A world to read a spawn from. */
export function build1() {
  return Object.assign(Object.create(null), {
    def: { teams: duo(SPAWNS) },
  });
}
