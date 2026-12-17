import { describe, expect, it } from 'vitest';
import { AMMO_MAX, RAIL_MAX, RIFLE_MAX } from '../constants/guns';
import {
  FLAK_BOUNCES,
  FLAK_CONE,
  FLAK_COOL,
  FLAK_LOAD,
  FLAK_MAX,
  FLAK_PELLET,
  FLAK_PELLETS,
  FLAK_R,
  FLAK_RANGE,
  FLAK_RELOAD,
  FLAK_SHARD,
  FLAK_SHARDS,
  FLAK_SPEED,
  PELLET_CONE,
  PELLET_RANGE,
} from './constants';
import { HP_MAX } from '../constants/health';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { STILL, spawn } from '../physics';
import { launch, speedOf } from '../plasma';
import type { Flying } from '../plasma';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { encodeInput, onWire } from '../protocol/input';
import { Room } from '../room';
import { KEY, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { Spawn, WorldDef } from '../world';
import { duo } from '../../../test/teams';
import { ricochet } from './bounce';
import { pellets, shards, spread } from './shells';

const { FIRE, SPECIAL, RAIL, RIFLE, RELOAD, BLADE } = KEY;
/** The keys that want the flak shotgun in hand. */
const FLAK = RAIL | RIFLE;
const EAST = (3 * Math.PI) / 2;
const SPAWNS: Spawn[] = [
  [4, 1, 4, EAST],
  [4, 1, 12, EAST],
];
/** A flat slab at y = 1 with a flak rack for each team, far from the spawns. */
const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { ...duo(SPAWNS)[0], base: [-60, 1, 4], flak: [-20, 1, 52] },
    {
      base: [60, 1, 4],
      spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 40, y, z, yaw]),
      flak: [60, 1, 52],
    },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const arena = build(ARENA);
/** What the flak rack gives. */
const ARMED = { flak: FLAK_MAX, shells: FLAK_LOAD };

/** A red marine standing on the slab at (x, z), with `over`. */
const man = (x = 0, z = 0, over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(1, arena, 0, 0), STILL, { x, y: 1, z, yaw: EAST }, over);
/** n steps of `p` holding `keys`; the strikes they returned. */
const hold = (p: PlayerState, n: number, keys: number, role: number = ROLE.MARINE) =>
  Array.from({ length: n }, () =>
    step(p, onWire({ seq: 0, keys, yaw: EAST, pitch: 0 }), arena, 0, true, [], KITS[role]),
  );

describe('the flak shotgun in hand', () => {
  it('is wanted with RAIL and RIFLE together, not with either alone, and BLADE still wins', () => {
    const p = man(0, 0, {
      ...ARMED,
      ammo: AMMO_MAX,
      rail: RAIL_MAX,
      rifle: RIFLE_MAX,
      blade: true,
    });
    const hands = (keys: number) => {
      hold(p, 1, keys);
      return [p.wield, p.railed, p.rifled, p.flaked].map(Boolean);
    };
    expect(hands(FLAK)).toEqual([false, false, false, true]);
    expect(hands(RAIL)).toEqual([false, true, false, false]);
    expect(hands(RIFLE)).toEqual([false, false, true, false]);
    expect(hands(FLAK | BLADE)).toEqual([true, false, false, false]);
    expect(hands(0)).toEqual([false, false, false, false]);
    // The last he has of all when he wants nothing he has.
    const q = man(0, 0, ARMED);
    hold(q, 1, 0);
    expect(q.flaked).toBe(true);
  });

  it('is taken at its rack on arrival by the marine alone (the Hunter’s wrist laser is in repeater/): FLAK_MAX shells, two in the barrels', () => {
    for (const [role, flak] of [
      [ROLE.MARINE, FLAK_MAX],
      [ROLE.ASTRONAUT, FLAK_MAX],
      [ROLE.NINJA, -1],
      [ROLE.XENO, -1],
    ]) {
      const p = man(-20, 52);
      hold(p, 1, FLAK, role);
      expect(p.flak, `role ${role}`).toBe(flak);
      expect(p.shells, `role ${role}`).toBe(flak < 0 ? 0 : FLAK_LOAD);
      expect(p.inFlak, `role ${role}`).toBe(true);
    }
    // Staying gives nothing more; out of the circle and back in fills it again.
    const p = man(-20, 52);
    hold(p, 1, FLAK);
    hold(p, 1, FLAK | FIRE);
    hold(p, 30, FLAK);
    expect(p.flak).toBe(FLAK_MAX - 1);
    Object.assign(p, { x: -20, z: 40 });
    hold(p, 1, FLAK);
    expect(p.inFlak).toBe(false);
    Object.assign(p, { x: -20, z: 52 });
    hold(p, 1, FLAK);
    expect([p.flak, p.shells]).toEqual([FLAK_MAX, FLAK_LOAD]);
  });

  it('fires one barrel on FIRE: eight shards counted, a shell spent; held, the other after FLAK_COOL', () => {
    const p = man(0, 0, ARMED);
    hold(p, 1, FLAK);
    expect(hold(p, 1, FLAK | FIRE)).toEqual([STRIKE.FLAK]);
    expect(p).toMatchObject({
      shells: 1,
      flak: FLAK_MAX - 1,
      shots: FLAK_SHARDS,
      power: 1,
      cool: FLAK_COOL,
    });
    const next = hold(p, FLAK_COOL, FLAK | FIRE);
    expect(next.slice(0, -1).every(s => s === STRIKE.NONE)).toBe(true);
    expect(next.at(-1)).toBe(STRIKE.FLAK);
    expect(p).toMatchObject({ shells: 0, flak: FLAK_MAX - 2, shots: 2 * FLAK_SHARDS });
  });

  it('breaks open when both barrels are spent: FLAK_RELOAD ticks without a shot, then two shells', () => {
    const p = man(0, 0, { flak: 9, shells: 0 });
    // The step that finds it empty opens it, FLAK_RELOAD more close it, and it fires on that one.
    const strikes = hold(p, FLAK_RELOAD, FLAK | FIRE);
    expect(strikes.every(s => s === STRIKE.NONE)).toBe(true);
    expect([p.shells, p.reload]).toEqual([0, 1]);
    expect(hold(p, 1, FLAK | FIRE)).toEqual([STRIKE.FLAK]);
    expect([p.flak, p.shells]).toEqual([8, 1]);
  });

  it('reloads one barrel on RELOAD, as many as he carries, and a switch of weapon drops it', () => {
    const p = man(0, 0, { flak: 5, shells: 1, ammo: AMMO_MAX });
    hold(p, 1, FLAK | RELOAD);
    expect(p.reload).toBe(FLAK_RELOAD);
    hold(p, FLAK_RELOAD, FLAK);
    expect([p.flak, p.shells]).toEqual([5, 2]);
    // With one shell carried, the barrels hold one.
    const q = man(0, 0, { flak: 1, shells: 0 });
    hold(q, FLAK_RELOAD + 1, FLAK);
    expect([q.flak, q.shells]).toEqual([1, 1]);
    // To the gun mid-swap and back: the swap starts over.
    const r = man(0, 0, { flak: 5, shells: 0, ammo: AMMO_MAX, mag: 5 });
    hold(r, 10, FLAK);
    hold(r, 1, 0);
    expect([r.reload, r.shells]).toEqual([0, 0]);
    hold(r, FLAK_RELOAD, FLAK);
    expect(r.shells).toBe(0);
    hold(r, 1, FLAK);
    expect(r.shells).toBe(FLAK_LOAD);
  });

  it('fires both barrels at once on SPECIAL: fourteen pellets, or seven with one shell', () => {
    const p = man(0, 0, ARMED);
    hold(p, 1, FLAK);
    expect(hold(p, 1, FLAK | SPECIAL | FIRE)).toEqual([STRIKE.BUCK]);
    expect(p).toMatchObject({
      shells: 0,
      flak: FLAK_MAX - 2,
      shots: 2 * FLAK_PELLETS,
      power: 2,
    });
    const q = man(0, 0, { ...ARMED, shells: 1 });
    hold(q, 1, FLAK | SPECIAL);
    expect(q).toMatchObject({ shells: 0, flak: FLAK_MAX - 1, shots: FLAK_PELLETS, power: 1 });
    expect(pellets(q)).toHaveLength(FLAK_PELLETS);
    // Not while empty, nor busy reloading.
    expect(hold(q, 10, FLAK | SPECIAL)).toEqual(new Array(10).fill(STRIKE.NONE));
  });

  it('fires nothing while the match is over, and is gone at a respawn of a class that takes none', () => {
    const p = man(0, 0, ARMED);
    hold(p, 1, FLAK);
    expect(step(p, onWire({ seq: 0, keys: FLAK | FIRE, yaw: 0, pitch: 0 }), arena, 0, false)).toBe(
      STRIKE.NONE,
    );
    expect(p.shells).toBe(FLAK_LOAD);
    hold(p, 1, FLAK, ROLE.NINJA);
    expect([p.flak, p.shells, p.flaked]).toEqual([-1, 0, false]);
  });
});

describe('the flak shotgun’s balls', () => {
  it('spreads them over its cone, each its own way, turned by the shot', () => {
    for (const [n, cone] of [
      [FLAK_SHARDS, FLAK_CONE],
      [2 * FLAK_PELLETS, PELLET_CONE],
    ]) {
      const s = spread(n, cone, 9);
      expect(s).toHaveLength(n);
      for (const [a, b] of s) {
        expect(Math.hypot(a, b)).toBeLessThanOrEqual(cone);
      }
      expect(new Set(s.map(v => v.join())).size).toBe(n);
      expect(spread(n, cone, 10)).not.toEqual(s);
      expect(spread(n, cone, 9)).toEqual(s);
    }
  });

  it('names a barrel’s shards by the shots up to his count, from his eye, at FLAK_SPEED', () => {
    const p = man(0, 0, { ...ARMED, shots: 250 });
    hold(p, 1, FLAK | FIRE);
    const b = shards(p, 0);
    expect(b.map(q => q.id)).toEqual(
      Array.from({ length: FLAK_SHARDS }, (_, k) => (251 + k) & 255),
    );
    const eye = launch(p);
    for (const q of b) {
      expect(q).toMatchObject({
        x: eye.x,
        y: eye.y,
        z: eye.z,
        power: FLAK_SHARD,
        left: FLAK_RANGE,
      });
      expect(Math.hypot(q.dx, q.dy, q.dz)).toBeCloseTo(1, 12);
      // Within the cone of the look.
      expect(q.dx * eye.dx + q.dy * eye.dy + q.dz * eye.dz).toBeGreaterThan(
        Math.cos(FLAK_CONE) - 1e-9,
      );
      expect(speedOf(q)).toBe(FLAK_SPEED);
    }
    expect(pellets({ ...p, power: 2 })[0]).toMatchObject({
      power: FLAK_PELLET,
      left: PELLET_RANGE,
    });
  });
});

describe('a flak shard’s bounce', () => {
  /** A closed box 8 m wide in x, 30 m long in z, 6 m high, its floor at y = 0. */
  const BOX = build({
    ...ARENA,
    brushes: [
      { min: [-10, -1, -20], max: [10, 0, 20], top: TEX.TILE, side: TEX.BRICK },
      { min: [-10, 6, -20], max: [10, 7, 20], top: TEX.TILE, side: TEX.BRICK },
      { min: [-5, 0, -20], max: [-4, 6, 20], top: TEX.TILE, side: TEX.BRICK },
      { min: [4, 0, -20], max: [5, 6, 20], top: TEX.TILE, side: TEX.BRICK },
      { min: [-10, 0, -16], max: [10, 6, -15], top: TEX.TILE, side: TEX.BRICK },
      { min: [-10, 0, 15], max: [10, 6, 16], top: TEX.TILE, side: TEX.BRICK },
    ],
  });
  const shard = (dx: number, dy: number, dz: number): Flying => {
    const n = Math.hypot(dx, dy, dz);
    return {
      id: 1,
      by: 1,
      team: 0,
      x: 0,
      y: 3,
      z: 0,
      dx: dx / n,
      dy: dy / n,
      dz: dz / n,
      burst: false,
      power: FLAK_SHARD,
      left: FLAK_RANGE,
      bounces: 0,
    };
  };
  /** Flies `b` tick by tick until it bursts; where it went, and the ticks it took. */
  const flight = (b: Flying) => {
    const at: [number, number, number][] = [];
    for (let k = 0; k < 10 * TICK_HZ && !b.burst; k++) {
      ricochet(BOX, b, FLAK_SPEED / TICK_HZ, []);
      at.push([b.x, b.y, b.z]);
    }
    return at;
  };

  it('turns off a wall at the same speed, the way a mirror sends light back, twice, and bursts on the third', () => {
    const b = shard(1, 0, 0.1);
    const at = flight(b);
    expect(b).toMatchObject({ burst: true, bounces: FLAK_BOUNCES });
    // Wall to wall across the box: from x 0 to the east wall, back to the west one and east
    // again, 3.92 m short of each (its radius), 4 + 8 + 8 metres of path, then burst on it.
    expect(b.dx).toBeGreaterThan(0);
    expect(b.dz).toBeGreaterThan(0);
    expect(b.x).toBeCloseTo(4 - 0.08, 3);
    // ray() meets a brush's grown face only from the grid cells the centre crosses: a tick that
    // ends within the radius of a wall, short of the wall's cell, goes on into that margin, and the
    // bounce comes the next tick from there. So each turn may add up to two radii of path.
    const path = Math.hypot(1, 0.1) * (3.92 + 7.84 + 7.84);
    expect(FLAK_RANGE - b.left).toBeGreaterThan(path - 2 * FLAK_BOUNCES * FLAK_R * 1.01);
    expect(FLAK_RANGE - b.left).toBeLessThan(path + 2 * FLAK_BOUNCES * FLAK_R * 1.01);
    for (const [x, y, z] of at) {
      expect(Math.abs(x)).toBeLessThan(4);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(6);
      expect(Math.abs(z)).toBeLessThan(15);
    }
  });

  it('bounces off the floor and the ceiling as off a wall', () => {
    const b = shard(0, -1, 0.3);
    flight(b);
    expect(b).toMatchObject({ burst: true, bounces: FLAK_BOUNCES });
    // Down, up, and down again onto the floor.
    expect(b.dy).toBeLessThan(0);
    expect(b.y).toBeCloseTo(0.08, 3);
  });

  it('ends at FLAK_RANGE of path, bounces or not', () => {
    const b = shard(0, 0, 1);
    flight(b);
    // Down the box's length: 14.92 m to the far wall, back 29.84 m, its path runs out first.
    expect(b).toMatchObject({ burst: true, bounces: 1, left: 0 });
    // (Less the millimetre it steps back off the wall.)
    expect(b.z).toBeCloseTo(14.92 - (FLAK_RANGE - 14.92), 2);
  });

  it('goes the same way on every run: in float32', () => {
    const [a, b] = [shard(1, 0.4, 0.2), shard(1, 0.4, 0.2)];
    const [p, q] = [flight(a), flight(b)];
    expect(p).toEqual(q);
    expect(a.x).toBe(Math.fround(a.x));
  });
});

type Peer = Conn & { bins: ArrayBuffer[] };

describe('the flak shotgun in a room', () => {
  const match = () => {
    const room = new Room({}, ARENA);
    /** The text messages the room sends, to anyone. */
    const texts: string[] = [];
    const join = (name: string): Peer => {
      const c: Peer = {
        bins: [],
        send: d => (typeof d === 'string' ? texts.push(d) : c.bins.push(d)),
      };
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
      return c;
    };
    // Red, blue: the smaller team first.
    const [cy, bob] = ['Cy', 'Bob'].map(join);
    const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
    let seq = 0;
    const send = (c: Peer, keys: number) =>
      room.receive(
        c,
        encodeInput({ seq: seq++ & 0xffff, keys, yaw: EAST, pitch: 0, view: room['ticks'] }),
      );
    const put = (c: Peer, x: number, over: Partial<PlayerState> = {}) =>
      Object.assign(state(c), STILL, { x, y: 1, z: 0, vy: 0, yaw: EAST }, over);
    const ticks = (n: number) => {
      for (let k = 0; k < n; k++) {
        room.tick();
      }
    };
    return { room, cy, bob, state, send, put, ticks, texts };
  };
  /** Cy with the shotgun in hand at the origin, Bob `x` metres east of him, a snapshot tick on. */
  const ready = (x: number, over: Partial<PlayerState> = {}) => {
    const m = match();
    m.put(m.cy, 0, ARMED);
    m.put(m.bob, x, over);
    m.send(m.cy, FLAK);
    m.ticks(SNAP_EVERY);
    return m;
  };

  it('throws a barrel’s eight shards on FIRE, both barrels’ fourteen pellets on SPECIAL', () => {
    const m = ready(50);
    m.send(m.cy, FLAK | FIRE);
    expect(m.room['balls'].filter(b => b.power === FLAK_SHARD)).toHaveLength(FLAK_SHARDS);
    m.ticks(FLAK_COOL);
    m.put(m.cy, 0, ARMED);
    m.send(m.cy, FLAK | SPECIAL);
    expect(m.room['balls'].filter(b => b.power === FLAK_PELLET)).toHaveLength(2 * FLAK_PELLETS);
    // All gone after their range, none hitting Bob 50 m off.
    m.ticks(2 * TICK_HZ);
    expect(m.room['balls'].filter(b => !b.burst)).toHaveLength(0);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
  });

  it('puts a whole enemy down with both barrels at point blank, each pellet a hit, a flak frag', () => {
    const m = ready(2);
    m.send(m.cy, FLAK | SPECIAL);
    m.ticks(10);
    expect(m.state(m.bob).down).toBeGreaterThan(0);
    expect(m.state(m.cy).hits).toBeGreaterThanOrEqual(HP_MAX);
    const frags = m.texts.map(t => JSON.parse(t)).filter(t => t.t === 'frag');
    // One message to each of the two players.
    expect(frags).toMatchObject([
      { by: 0, who: 1, how: FRAG.FLAK, arm: ARM.FLAK },
      { by: 0, who: 1, how: FRAG.FLAK, arm: ARM.FLAK },
    ]);
  });

  it('takes FLAK_HP a shard that hits, twice that with a double damage', () => {
    const one = ready(4);
    one.send(one.cy, FLAK | FIRE);
    one.ticks(30);
    const hits = one.state(one.cy).hits;
    expect(hits).toBeGreaterThanOrEqual(4);
    expect(one.state(one.bob).hp).toBe(HP_MAX - hits);
    const two = ready(4);
    two.state(two.cy).fury = 600;
    two.send(two.cy, FLAK | FIRE);
    two.ticks(30);
    expect(two.state(two.bob).hp).toBe(Math.max(0, HP_MAX - 2 * two.state(two.cy).hits));
  });

  it('is gone when he goes down, shells and all', () => {
    const m = ready(50);
    m.room['harm'](m.room['peers'].get(m.cy)!, HP_MAX);
    expect(m.state(m.cy)).toMatchObject({ flak: -1, shells: 0, flaked: false });
  });
});

describe('the flak racks of the maps', () => {
  it('stand on the training roofs’ row, where a marine walking in takes the shotgun', () => {
    const w = build(ROOFTOPS);
    for (const team of [0, 1]) {
      const at = ROOFTOPS.teams[team].flak!;
      const p = Object.assign(spawn(1, w, 0, team), STILL, { x: at[0], y: at[1], z: at[2] });
      step(p, onWire({ seq: 0, keys: FLAK, yaw: 0, pitch: 0 }), w, team);
      expect([p.flak, p.shells, p.flaked]).toEqual([FLAK_MAX, FLAK_LOAD, true]);
    }
  });
});
