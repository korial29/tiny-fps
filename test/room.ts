// Test helpers: the arena world, a recording peer and the room drivers shared by the pieces of the room tests.
import { ACCEL } from '../src/shared/constants/movement';
import { RUN_SPEED, TICK_HZ } from '../src/shared/constants/core';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { encodeInput } from '../src/shared/protocol/input';
import type { ServerText } from '../src/shared/protocol/text';
import type { Room } from '../src/shared/room';
import { TEX } from '../src/shared/types';
import type { Conn, Input, Snapshot } from '../src/shared/types';
import type { Spawn, WorldDef } from '../src/shared/world';

/** Metres run in n steps of forward from a stand, with the ground acceleration. */
export const ramp = (n: number): number => {
  let [v, d] = [0, 0];
  for (let k = 0; k < n; k++) {
    v = Math.min(RUN_SPEED, v + ACCEL / TICK_HZ);
    d += v / TICK_HZ;
  }
  return d;
};

/** Eight spawns on the slab, 4 m or more apart, for each team: the red ones near the origin, the blue ones 60 m east. */
const SPAWNS: Spawn[] = [
  [4, 1, 4, (3 * Math.PI) / 2],
  [4, 1, 12, (3 * Math.PI) / 2],
  [8, 1, 8, (3 * Math.PI) / 2],
  [12, 1, 4, (3 * Math.PI) / 2],
  [12, 1, 12, (3 * Math.PI) / 2],
  [2, 1, 8, (3 * Math.PI) / 2],
  [8, 1, 2, (3 * Math.PI) / 2],
  [8, 1, 14, (3 * Math.PI) / 2],
];

/** A flat 200 m slab at y = 1, with eight spawns for each team and their flags 60 m apart on the line red spawn 0 faces. */
export const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { base: [-30, 1, 4], spawns: SPAWNS },
    { base: [30, 1, 4], spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 60, y, z, yaw]) },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

/** A peer that records what the room sends it. */
export const peer = () => {
  const texts: ServerText[] = [];
  const bins: ArrayBuffer[] = [];
  const conn: Conn & { texts: ServerText[]; bins: ArrayBuffer[] } = {
    texts,
    bins,
    send: data => (typeof data === 'string' ? texts.push(JSON.parse(data)) : bins.push(data)),
  };
  return conn;
};
export type Peer = ReturnType<typeof peer>;

export const roster = (c: Peer) => {
  const r = c.texts.filter(m => m.t === 'roster').pop();
  if (r?.t !== 'roster') {
    throw new Error('no roster');
  }
  return r;
};
export const names = (c: Peer): string[] => roster(c).players.map(p => p.name);
export const snap = (c: Peer): Snapshot => decodeSnapshot(c.bins.at(-1)!)!;

export const join = (room: Room, name: unknown = 'a'): Peer => {
  const c = peer();
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name }));
  return c;
};

export const input = (seq: number, keys = 0, yaw = 0): ArrayBuffer =>
  encodeInput({ seq, keys, yaw, pitch: 0 } satisfies Input);

export const ticks = (room: Room, n: number): void => {
  for (let k = 0; k < n; k++) {
    room.tick();
  }
};
