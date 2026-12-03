// The power-ups (the user, 2026-11-28): the double damage and the super armour, on the host, on the
// wire and on each map.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../test/pilot';
import { duo } from '../../test/teams';
import { FRAME, ISLETS, STEPS, ZED, isletOf } from './beach';
import { ARMOR_MAX, BOON_BACK, FURY_TICKS, HP_MAX, SUPER_ARMOR } from './constants/health';
import { GRAB_MAX } from './constants/movement';
import { SWIM_DEPTH, SNAP_EVERY, TICK_HZ } from './constants/core';
import { PACK_BITS } from './constants/guns';
import { MAPS } from './maps';
import { ZED as ZED_MOON } from './moon';
import { STILL } from './physics';
import { decodeSnapshot } from './protocol/decode';
import { Room } from './room';
import { KEY, MODE, TEX } from './types';
import type { Conn, PlayerState, Snapshot } from './types';
import { build } from './world';
import type { Spawn, WorldDef } from './world';

const EAST = (3 * Math.PI) / 2;
const SPAWNS: Spawn[] = [
  [4, 1, 4, EAST],
  [4, 1, 12, EAST],
  [8, 1, 8, EAST],
  [12, 1, 4, EAST],
];
/** A flat slab at y = 1 with an armour, a double damage and a super armour on it, apart. */
const SLAB: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { ...duo(SPAWNS)[0], base: [-60, 1, 4] },
    { base: [60, 1, 4], spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 40, y, z, yaw]) },
  ],
  vests: [[0, 1, 30]],
  furies: [[0, 1, 50]],
  plates: [[0, 1, 70]],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

type Peer = Conn & { bins: ArrayBuffer[] };
/** Two players: Ann red (id 0), Bob blue (1), standing still on the slab. */
const match = () => {
  const room = new Room({}, SLAB);
  const join = (name: string): Peer => {
    const c: Peer = { bins: [], send: d => typeof d !== 'string' && c.bins.push(d) };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name }));
    return c;
  };
  const [ann, bob] = ['Ann', 'Bob'].map(join);
  const peer = (c: Peer) => room['peers'].get(c)!;
  const state = (c: Peer): PlayerState => peer(c).state;
  const api = {
    room,
    ann,
    bob,
    state,
    put: (c: Peer, x: number, z: number, over: Partial<PlayerState> = {}) =>
      Object.assign(state(c), STILL, { x, y: 1, z, vy: 0, yaw: EAST, ground: true }, over),
    ticks: (n: number) => {
      for (let k = 0; k < n; k++) {
        room.tick();
      }
    },
    /** `hp` of damage from `by` to `foe`, as a shot or a cut deals it. */
    harm: (foe: Peer, hp: number, by: Peer) => room['harm'](peer(foe), hp, peer(by)),
    /** The last snapshot to `c`, a snapshot tick later. */
    snap: (c: Peer): Snapshot => {
      api.ticks(SNAP_EVERY);
      return decodeSnapshot(c.bins.at(-1)!)!;
    },
  };
  return api;
};
/** Whether pickup k (the armour 0, the double damage 1, the super armour 2) is there to take. */
const there = (s: Snapshot, k: number) => Math.floor((s.packs ?? 0) / 2 ** k) % 2 === 1;

describe('the double damage', () => {
  it('doubles what its taker deals for FURY_TICKS, then is back BOON_BACK s after it was taken', () => {
    const m = match();
    m.put(m.ann, 0, 50);
    m.put(m.bob, 20, 0);
    m.ticks(1);
    expect(m.state(m.ann).fury).toBe(FURY_TICKS - 0);
    expect(FURY_TICKS).toBe(20 * TICK_HZ);
    expect(there(m.snap(m.bob), 1)).toBe(false);
    m.put(m.ann, 10, 0);
    m.harm(m.bob, 1, m.ann);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
    // Only what he deals: Bob's hit on him is 1.
    m.harm(m.ann, 1, m.bob);
    expect(m.state(m.ann).hp).toBe(HP_MAX - 1);
    m.ticks(FURY_TICKS);
    expect(m.state(m.ann).fury).toBe(0);
    m.harm(m.bob, 1, m.ann);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 3);
    expect(BOON_BACK).toBe(60);
    m.ticks(BOON_BACK * TICK_HZ - FURY_TICKS - 3 * SNAP_EVERY);
    expect(there(m.snap(m.bob), 1)).toBe(false);
    m.ticks(2 * SNAP_EVERY);
    expect(there(m.snap(m.bob), 1)).toBe(true);
  });

  it('goes with the player who goes down', () => {
    const m = match();
    m.put(m.ann, 0, 50);
    m.ticks(1);
    m.put(m.bob, 20, 0);
    m.harm(m.ann, HP_MAX, m.bob);
    expect(m.state(m.ann)).toMatchObject({ hp: 0, fury: 0 });
  });

  it('is told on the wire while it runs, to every client', () => {
    const m = match();
    m.put(m.ann, 0, 50);
    m.put(m.bob, 20, 0);
    m.ticks(1);
    const [ann, bob] = [0, 1].map(id => m.snap(m.bob).players.find(p => p.id === id)!);
    expect(ann.fury).toBe(1);
    expect(bob.fury ?? 0).toBe(0);
  });
});

describe('the super armour', () => {
  it('fills the armour to SUPER_ARMOR, on the wire too, and a vest does not take it back to ARMOR_MAX', () => {
    const m = match();
    expect(SUPER_ARMOR).toBe(8);
    m.put(m.ann, 0, 70, { armor: 1 });
    m.ticks(1);
    expect(m.state(m.ann).armor).toBe(SUPER_ARMOR);
    expect(m.snap(m.ann).players.find(p => p.id === 0)!.armor).toBe(SUPER_ARMOR);
    m.put(m.ann, 0, 30, { armor: SUPER_ARMOR });
    m.ticks(1);
    expect(m.state(m.ann).armor).toBe(SUPER_ARMOR);
    expect(there(m.snap(m.ann), 0)).toBe(true);
    // The hits wear it down past ARMOR_MAX, and the vest fills it back to ARMOR_MAX only.
    m.harm(m.ann, SUPER_ARMOR - 1, m.bob);
    expect(m.state(m.ann)).toMatchObject({ hp: HP_MAX, armor: 1 });
    m.ticks(1);
    expect(m.state(m.ann).armor).toBe(ARMOR_MAX);
  });

  it('is not taken at full super armour, and is back BOON_BACK s after it was taken', () => {
    const m = match();
    m.put(m.ann, 0, 70);
    m.ticks(1);
    m.put(m.ann, 0, 0);
    m.put(m.bob, 0, 70, { armor: SUPER_ARMOR });
    m.ticks(BOON_BACK * TICK_HZ + 1);
    expect(there(m.snap(m.ann), 2)).toBe(true);
    m.put(m.ann, 0, 70, { armor: SUPER_ARMOR - 1 });
    m.ticks(1);
    expect(m.state(m.ann).armor).toBe(SUPER_ARMOR);
    expect(there(m.snap(m.ann), 2)).toBe(false);
  });
});

describe('the power-ups on the maps', () => {
  for (const key of ['highline', 'tranquility', 'landfall'] as const) {
    it(`${key}: one of each on the centre line, within PACK_BITS with the packs`, () => {
      const def = MAPS[key];
      const [red, blue] = def.teams.map(t => t.base[2]);
      expect(def.furies).toHaveLength(1);
      expect(def.plates).toHaveLength(1);
      for (const [, , z] of [...def.furies!, ...def.plates!]) {
        expect(z).toBeCloseTo((red + blue) / 2, 6);
      }
      const { packs = [], ammo = [], cells = [], vests = [], furies, plates } = def;
      const n = [packs, ammo, cells, vests, furies!, plates!].flat().length;
      expect(n).toBeLessThanOrEqual(PACK_BITS);
    });
  }
});

/**
 * Whether a runner standing at one of `starts` and sprinting at (x, z) makes it up onto the top at
 * `top` within 1.5 m of it: a jump at some step of the run, a double jump some steps later (or
 * none), forward and sprint held all the way, a ledge caught and climbed. The first way found.
 */
const reaches = (
  w: ReturnType<typeof build>,
  starts: [number, number, number][],
  [x, top, z]: number[],
): string | undefined => {
  for (const [sx, sy, sz] of starts) {
    const yaw = toward(sx, sz, x, z);
    for (let jump = 0; jump < 40; jump += 2) {
      for (const again of [0, 6, 10, 14, 18, 22, 26]) {
        const s = Sim.at(w).put(sx, sy, sz, yaw).settle();
        for (let k = 0; k < 240; k++) {
          const at = s.p;
          const press = k === jump || (again && k === jump + again) ? KEY.JUMP : 0;
          s.step(KEY.FORWARD | KEY.SPRINT | press, toward(at.x, at.z, x, z));
          if (at.ground && Math.abs(at.y - top) < 0.01 && Math.hypot(at.x - x, at.z - z) < 1.5) {
            return `from ${sx}, ${sz}: jump at ${jump}, again ${again}`;
          }
          if (at.y < top - 6 || at.mode === MODE.SWIM) {
            break;
          }
        }
      }
    }
  }
  return undefined;
};

describe('the power-ups are reached', () => {
  it('on Landfall, from the last column up to each tall islet, never from the islets round it nor the water (the user, 2026-11-30)', () => {
    const w = build(MAPS.landfall);
    // The last column of each way up (beach/islets.ts STEPS): the double damage's, the super armour's.
    const last = [STEPS[2], STEPS[6]];
    for (const [k, at] of [...MAPS.landfall.furies!, ...MAPS.landfall.plates!].entries()) {
      const c = last[k];
      const top = isletOf(c).top;
      expect(reaches(w, [[c[0], top, c[1]]], at), `${at} from its column`).toBeDefined();
      expect(reaches(w, [[c[0], top, ZED - c[1]]], at), `${at} from the twin`).toBeDefined();
      // The two nearest islets, red's, and their twins: too low now.
      const near = ISLETS.map(l => [l, Math.hypot(l[0] - at[0], l[1] - at[2])] as const)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 2)
        .map(([l]) => l);
      for (const l of near) {
        const top = isletOf(l).top;
        expect(reaches(w, [[l[0], top, l[1]]], at), `${at} from ${l[0]}, ${l[1]}`).toBeUndefined();
        expect(reaches(w, [[l[0], top, ZED - l[1]]], at), `${at} from the twin`).toBeUndefined();
      }
      expect(at[1] - (FRAME.water - SWIM_DEPTH)).toBeGreaterThan(GRAB_MAX);
    }
  });

  it('on Highline, the super armour by a long jump down from a platform over Midtown, the double damage along the Spine’s beam', () => {
    const w = build(MAPS.highline);
    const [plate] = MAPS.highline.plates!;
    const starts: [number, number, number][] = [];
    for (let x = 24.8; x < 28.5; x += 0.9) {
      for (let z = 129.3; z < 133; z += 0.9) {
        starts.push([x, 23.8, z]);
      }
    }
    expect(reaches(w, starts, plate)).toBeDefined();
    // The beam runs 14 m either side of it: a walk along it from its end.
    const [fury] = MAPS.highline.furies!;
    const beam = MAPS.highline.brushes.find(
      b =>
        b.min[0] < fury[0] &&
        b.max[0] > fury[0] &&
        b.min[2] < fury[2] &&
        b.max[2] > fury[2] &&
        b.max[1] === fury[1],
    )!;
    expect(beam.max[0] - beam.min[0]).toBeLessThan(0.6);
    expect(beam.min[2]).toBeLessThan(fury[2] - 10);
  });

  it('on Tranquility, by a sprint and a jump from the rille’s lip onto each spire', () => {
    const w = build(MAPS.tranquility);
    for (const at of [...MAPS.tranquility.furies!, ...MAPS.tranquility.plates!]) {
      const starts: [number, number, number][] = [0, 1, 2, 3].map(k => [
        at[0],
        3,
        ZED_MOON / 2 + 12 + k,
      ]);
      expect(reaches(w, starts, at), `${at}`).toBeDefined();
    }
  });
});
