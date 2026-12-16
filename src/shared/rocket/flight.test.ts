import { describe, expect, it } from 'vitest';
import { HP_MAX } from '../constants/health';
import { PLAYER_R, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { STRIKE, step } from '../gun';
import { ROOFTOPS } from '../map';
import { STILL, spawn } from '../physics';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput, onWire } from '../protocol/input';
import { Room } from '../room';
import { KEY, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { Spawn, WorldDef } from '../world';
import { duo } from '../../../test/teams';
import { LAGS, race } from '../../../test/arms';
import {
  BOUNCER,
  BOUNCER_FUSE,
  BOUNCER_SPEED,
  ROCKET,
  ROCKET_BLAST,
  ROCKET_FAN,
  ROCKET_HP,
  ROCKET_LOAD,
  ROCKET_MAX,
  ROCKET_SPEED,
} from './constants';
import { soar } from './flight';
import { bouncers, rockets } from './shells';

const { FIRE, SPECIAL, RAIL, BLADE } = KEY;
const HELD = BLADE | RAIL;
const EAST = (3 * Math.PI) / 2;
const SPAWNS: Spawn[] = [
  [4, 1, 4, EAST],
  [4, 1, 12, EAST],
];
/** A flat slab at y = 1, a wall 30 m east of the middle. */
const ARENA: WorldDef = {
  brushes: [
    { min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK },
    { min: [30, 1, -100], max: [32, 20, 100], top: TEX.TILE, side: TEX.BRICK },
  ],
  teams: [
    { ...duo(SPAWNS)[0], base: [-60, 1, 4] },
    { base: [60, 1, 4], spawns: SPAWNS.map(([x, y, z, yaw]): Spawn => [x + 40, y, z, yaw]) },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const arena = build(ARENA);
/** A red marine just after the launch of `n`, looking east. */
const man = (n: number, over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(
    spawn(1, arena, 0, 0),
    STILL,
    { x: 0, y: 1, z: 0, yaw: EAST },
    { power: n, shots: n },
    over,
  );
/** Flies `b` to its burst or its end; its place at each tick. */
const flight = (b: Flying, foes: PlayerState[] = []) => {
  const at: [number, number, number][] = [];
  while (!b.burst && b.left > 0 && at.length < 1000) {
    soar(arena, b, foes);
    at.push([b.x, b.y, b.z]);
  }
  return at;
};
const gap = (a: Flying, b: Flying) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('a volley', () => {
  it('leaves side by side, ROCKET_FAN apart, level at any pitch, named by the shots', () => {
    for (const pitch of [0, 1]) {
      const v = rockets(man(6, { pitch, shots: 2 }), 0);
      const eye = launch(man(1, { pitch }));
      expect(v.map(b => b.id)).toEqual([253, 254, 255, 0, 1, 2]);
      expect(v.every(b => b.power === ROCKET)).toBe(true);
      v.forEach((b, k) => {
        expect(Math.hypot(b.dx, b.dy, b.dz)).toBeCloseTo(1, 10);
        const off = Math.acos(b.dx * eye.dx + b.dy * eye.dy + b.dz * eye.dz);
        expect(off).toBeCloseTo(Math.abs(k - 2.5) * ROCKET_FAN, 6);
      });
      // Left to right across the look: facing east, from north (-z) to south.
      expect(v[0].dz).toBeLessThan(v[5].dz);
    }
    const [one] = rockets(man(1), 0);
    expect([one.dx, one.dz]).toEqual([launch(man(1)).dx, expect.closeTo(0, 10)]);
  });

  it('tight, flies as one bundle that turns round the look and stays together', () => {
    const v = rockets(man(6, { tight: true, pitch: 0.1 }), 0);
    const place: number[] = [];
    for (let k = 0; k < 45; k++) {
      v.forEach(b => soar(arena, b, []));
      const mid = v.reduce((s, b) => s + b.z / 6, 0);
      expect(Math.abs(mid)).toBeLessThan(0.02);
      v.forEach(b => expect(gap(b, v[0])).toBeLessThan(0.5));
      place.push(Math.atan2(v[0].y - v[3].y, v[0].z - v[3].z));
    }
    expect(gap(v[0], v[3])).toBeGreaterThan(0.3);
    expect(Math.hypot(v[0].x, v[0].z)).toBeGreaterThan((44 * ROCKET_SPEED * 0.97) / TICK_HZ);
    expect(new Set(place.map(a => Math.round(a))).size).toBeGreaterThan(4);
  });

  it('flies the same way on every run, in float32', () => {
    for (const make of [rockets, bouncers]) {
      const [a, b] = [0, 1].map(() => make(man(3, { tight: true, pitch: 0.3 }), 0)[0]);
      expect(flight(a)).toEqual(flight(b));
      expect([a.x, a.y, a.z]).toEqual([a.x, a.y, a.z].map(Math.fround));
    }
  });
});

describe('a bouncing grenade', () => {
  it('bounces off the wall and the floor, slower each time, lies still, and bursts at its fuse', () => {
    const [b] = bouncers(man(1, { x: 20, pitch: 0.2 }), 0);
    expect([b.power, b.v]).toEqual([BOUNCER, BOUNCER_SPEED]);
    const at = flight(b);
    expect(at).toHaveLength(BOUNCER_FUSE);
    expect(b.burst).toBe(true);
    for (const [x, y] of at) {
      expect(x).toBeLessThan(30);
      expect(y).toBeGreaterThan(1);
    }
    // Off the wall it came back, and it lies on the floor.
    expect(Math.max(...at.map(p => p[0]))).toBeGreaterThan(29);
    expect(b.x).toBeLessThan(29);
    expect(b.y).toBeLessThan(1.01);
    expect(b.v).toBe(0);
    expect(at.at(-1)).toEqual(at.at(-20));
  });

  it('bursts on a foe it meets in flight, and on one who walks into it as it lies', () => {
    const foe = man(0, { id: 2, x: 6 });
    const [b] = bouncers(man(1), 0);
    flight(b, [foe]);
    expect(b.burst).toBe(true);
    expect(b.x).toBeCloseTo(6 - PLAYER_R, 1);
    const [c] = bouncers(man(1), 0);
    for (let k = 0; k < BOUNCER_FUSE - 5; k++) {
      soar(arena, c, []);
    }
    expect([c.burst, c.v]).toEqual([false, 0]);
    expect(soar(arena, c, [man(0, { x: c.x + 0.2, z: c.z })])).toBeDefined();
    expect(c.burst).toBe(true);
  });
});

type Peer = Conn & { bins: ArrayBuffer[] };

describe('the rocket launcher in a room', () => {
  /** Cy and Dan red, Bob blue: Cy at the origin with the launcher in hand, the others where told. */
  const match = (bob: number, dan = -50) => {
    const room = new Room({}, ARENA);
    const texts: string[] = [];
    const [cy, b, d] = ['Cy', 'Bob', 'Dan'].map(name => {
      const c: Peer = {
        bins: [],
        send: m => (typeof m === 'string' ? texts.push(m) : c.bins.push(m)),
      };
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name }));
      return c;
    });
    const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
    expect(room['peers'].get(d)!.info.team).toBe(room['peers'].get(cy)!.info.team);
    const put = (c: Peer, x: number, over = {}) =>
      Object.assign(state(c), STILL, { x, y: 1, z: 0, vy: 0, yaw: EAST }, over);
    put(cy, 0, { rockets: ROCKET_MAX });
    put(b, bob);
    put(d, dan);
    let seq = 0;
    const send = (keys: number, pitch = 0) =>
      room.receive(
        cy,
        encodeInput({ seq: seq++, keys: HELD | keys, yaw: EAST, pitch, view: room['ticks'] }),
      );
    const ticks = (n: number) => {
      for (let k = 0; k < n; k++) {
        room.tick();
      }
    };
    ticks(SNAP_EVERY);
    return { room, cy, b, d, state, send, ticks, texts };
  };

  it('takes ROCKET_HP with a direct hit, puts down with the next, a rocket frag, and sends the rocket on the wire', () => {
    const m = match(10);
    m.send(FIRE);
    m.send(0);
    expect(m.room['balls']).toMatchObject([{ power: ROCKET, by: 0 }]);
    m.ticks(SNAP_EVERY);
    expect(decodeSnapshot(m.b.bins.at(-1)!)!.balls).toMatchObject([{ power: ROCKET, by: 0 }]);
    m.ticks(TICK_HZ);
    expect(m.state(m.b).hp).toBe(HP_MAX - ROCKET_HP);
    expect(m.state(m.cy)).toMatchObject({ hits: 1, hp: HP_MAX });
    for (let k = 0; k < ROCKET_LOAD; k++) {
      m.send(0);
      m.room.tick();
    }
    m.send(FIRE);
    m.send(0);
    m.ticks(TICK_HZ / 2);
    expect(m.state(m.b).down).toBeGreaterThan(0);
    const frag = m.texts.map(t => JSON.parse(t)).find(t => t.t === 'frag');
    expect(frag).toMatchObject({ by: 0, how: FRAG.ROCKET, arm: ARM.ROCKET });
  });

  it('hurts enemies less with the distance, its owner too, never a mate, and pushes no one', () => {
    // Down at the floor 1.6 m ahead: the owner, a mate and an enemy all within the blast.
    const m = match(4, 2.5);
    m.send(FIRE, -0.8);
    m.send(0, -0.8);
    m.ticks(20);
    const [cy, b, d] = [m.cy, m.b, m.d].map(m.state);
    expect(d.hp).toBe(HP_MAX);
    expect(cy.hp).toBeLessThan(HP_MAX);
    expect(b.hp).toBeLessThan(HP_MAX);
    expect(b.hp).toBeGreaterThan(0);
    expect([cy.vx, cy.vz, b.vx, b.vz]).toEqual([0, 0, 0, 0]);
    expect(cy.hits).toBe(1);
    // Past ROCKET_BLAST, nothing.
    const far = match(2 + ROCKET_BLAST + 1);
    far.send(FIRE, -0.8);
    far.send(0, -0.8);
    far.ticks(20);
    expect(far.state(far.b).hp).toBe(HP_MAX);
  });

  it('throws grenades on SPECIAL, gone after their fuse, and loses the launcher with its man', () => {
    const m = match(80);
    for (let k = 0; k <= ROCKET_LOAD; k++) {
      m.send(SPECIAL);
      m.room.tick();
    }
    m.send(0);
    expect(m.room['balls'].map(b => b.power)).toEqual([BOUNCER, BOUNCER]);
    m.ticks(BOUNCER_FUSE + SNAP_EVERY);
    expect(m.room['balls']).toHaveLength(0);
    m.send(FIRE);
    m.room['harm'](m.room['peers'].get(m.cy)!, HP_MAX);
    expect(m.state(m.cy)).toMatchObject({ rockets: -1, tubes: 0, volley: 0, rocketed: false });
  });
});

describe('the prediction against the room', () => {
  it('agrees exactly with the rocket launcher: the rack, the volleys, a bundle, a switch, under every lag', () => {
    const [rack, from] = [ROOFTOPS.teams[0].rocket!, ROOFTOPS.teams[0].spawns[0]];
    const yaw = Math.atan2(-(rack[0] - from[0]), -(rack[2] - from[2]));
    const walk = Math.round((Math.hypot(rack[0] - from[0], rack[2] - from[2]) - 0.5) * 10) + 3;
    const steps = [
      ...Array.from({ length: walk }, () => ({ keys: KEY.FORWARD, yaw, pitch: 0.4 })),
      // Up and away: no rocket comes back on him.
      ...Array.from({ length: 900 }, (_, k) => ({
        keys:
          (k % 300 < 290 ? HELD : 0) |
          (k % 130 < 90 ? FIRE : 0) |
          ((k % 170 > 100 && k % 170 < 112) || k % 130 > 126 ? SPECIAL : 0),
        yaw,
        pitch: 1.4,
      })),
    ];
    const p = spawn(0, build(ROOFTOPS), 0, 0);
    const w = build(ROOFTOPS);
    const struck = steps.map(i => step(p, onWire({ ...i, seq: 0 }), w, 0));
    expect(struck.filter(s => s === STRIKE.ROCKETS).length).toBeGreaterThan(4);
    expect(struck).toContain(STRIKE.BOUNCERS);
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true);
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
    }
  }, 60_000);
});
