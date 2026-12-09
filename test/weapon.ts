// Test helper: a four-player match in a Room, for the weapon tests (src/shared/weapon/).
import { cutOf } from '../src/shared/blade';
import { AMMO_MAX, RAIL_MAX } from '../src/shared/constants/guns';
import { CUTS } from '../src/shared/constants/blade';
import { EYE, SNAP_EVERY } from '../src/shared/constants/core';
import { STILL } from '../src/shared/physics';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { encodeInput } from '../src/shared/protocol/input';
import { Room } from '../src/shared/room';
import { FLAG, KEY, TEX } from '../src/shared/types';
import type { Conn, PlayerState, Rules, Snapshot } from '../src/shared/types';
import type { Spawn, WorldDef } from '../src/shared/world';
import { loaded } from './loaded';
import { duo } from './teams';

const { FIRE } = KEY;

export const EAST = (3 * Math.PI) / 2;

export const SPAWNS: Spawn[] = [
  [4, 1, 4, EAST],
  [4, 1, 12, EAST],
  [8, 1, 8, EAST],
  [12, 1, 4, EAST],
];
/**
 * A flat slab at y = 1, x and z from -100 to 100, with a wall across x = 30 that is 6 m high and
 * 20 m wide, a gun rack, a katana rack and a rail rack for each team and two health packs, two ammo packs.
 */
export const ARENA: WorldDef = {
  brushes: [
    { min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK },
    { min: [30, 1, -10], max: [30.5, 7, 10], top: TEX.STEEL, side: TEX.STEEL },
  ],
  teams: [
    {
      ...duo(SPAWNS)[0],
      base: [-60, 1, 4],
      rack: [-20, 1, 40],
      blade: [-20, 1, 43],
      rail: [-20, 1, 46],
      rifle: [-20, 1, 49],
    },
    {
      base: [60, 1, 4],
      spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 40, y, z, yaw]),
      rack: [60, 1, 40],
      blade: [60, 1, 43],
      rail: [60, 1, 46],
    },
  ],
  packs: [
    [20, 1, 20],
    [-20, 1, 20],
  ],
  ammo: [
    [20, 1, -20],
    [-20, 1, -20],
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

export type Peer = Conn & { bins: ArrayBuffer[] };
export interface Look {
  view?: number;
  yaw?: number;
  pitch?: number;
}

/**
 * Four players, who join in this order: Ann (id 0) and Cy (2) are red, Bob (1) and Dee (3) blue.
 * Nobody carries a flag and everyone stands still on the slab, with no gun, facing east.
 */
export const match = (rules: Partial<Rules> = {}, def = ARENA) => {
  const room = new Room(rules, def);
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
    /** Stands the player at (x, z) on the slab, at rest, facing east, with the gun when `ammo` says. */
    put: (c: Peer, x: number, z = 0, over: Partial<PlayerState> = {}) =>
      Object.assign(state(c), STILL, { x, y: 1, z, vy: 0, yaw: EAST, ground: true }, loaded(over)),
    carry: (c: Peer) => {
      const { id, team } = room['peers'].get(c)!.info;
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
    send: (c: Peer, keys: number, { view = room['ticks'], yaw = EAST, pitch = 0 }: Look = {}) => {
      const seq = seqs.get(c) ?? 0;
      seqs.set(c, seq + 1);
      room.receive(c, encodeInput({ seq, keys, yaw, pitch, view }));
    },
    /** A tap of FIRE: pressed, then let go on a second input, both seeing `look`: the release fires. */
    tap: (c: Peer, look: Look = {}) => {
      // Dead on, as after a rest (gun/spread.ts).
      state(c).bloom = 0;
      api.send(c, FIRE, look);
      api.send(c, 0, look);
    },
    /** n inputs of the player with `keys`, one a tick, tapping FIRE: pressed on one, let go on the next. */
    taps: (c: Peer, n: number, keys = 0, look: Look = {}) => {
      for (let k = 0; k < n; k++) {
        api.send(c, keys | (k % 2 ? 0 : FIRE), look);
        room.tick();
      }
    },
    /** A click of FIRE that starts a cut with `keys`, then n - 1 more inputs of `keys` alone, one a tick. */
    cut: (c: Peer, n: number, keys: number, look: Look = {}) => {
      for (let k = 0; k < n; k++) {
        api.send(c, keys | (k ? 0 : FIRE), look);
        room.tick();
      }
    },
    /** n inputs of the player, one a tick. */
    hold: (c: Peer, n: number, keys: number, look: Look = {}) => {
      for (let k = 0; k < n; k++) {
        api.send(c, keys, look);
        room.tick();
      }
    },
    /**
     * Taps FIRE until the player has fired `n` more shots, then ticks until their balls are
     * spent. The history the host rewinds to is written at snapshot ticks, so two ticks first let
     * it see the puts of the test.
     */
    fire: (c: Peer, n = 1, look: Look = {}) => {
      api.ticks(SNAP_EVERY);
      const to = (state(c).shots + n) & 255;
      for (let k = 0; k < 400 && state(c).shots !== to; k++) {
        // Each shot dead on, however close together a test fires them (gun/spread.ts).
        state(c).bloom = 0;
        api.hold(c, 1, k % 2 ? 0 : FIRE, look);
      }
      api.land();
    },
    /** Ticks until no ball flies. */
    land: () => {
      for (let k = 0; k < 300 && room['balls'].length; k++) {
        room.tick();
      }
    },
    snap: (c: Peer): Snapshot => decodeSnapshot(c.bins.at(-1)!)!,
    flag: (k: number) => room['ctf'].flags[k],
  };
  return api;
};

/**
 * The look of a standing player at a standing enemy `d` metres ahead on the slab: at his chest, under
 * the head band of a headshot (HEADSHOT), where a level look from the eye would hit his head.
 */
export const chest = (d: number, look: Look = {}): Look => ({
  ...look,
  pitch: Math.atan2(1.1 - EYE, d),
});

export const GUN = { ammo: AMMO_MAX };
export const RAILGUN = { rail: RAIL_MAX };

export const SWORD = { blade: true, ammo: -1 };

/**
 * The player clicks FIRE with `keys` and holds the keys up to the strike tick of the cut they give, and the room
 * has resolved it when this returns. The history the host rewinds to is written at snapshot ticks,
 * so two ticks first let it see the puts of the test.
 */
export const swing = (m: ReturnType<typeof match>, c: Peer, keys = 0, look: Look = {}) => {
  m.ticks(SNAP_EVERY);
  m.cut(c, CUTS[cutOf(keys)].strike + 1, keys, look);
};
