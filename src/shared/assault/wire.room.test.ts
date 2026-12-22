// The barbed wire (assault/wire.ts, physics/move.ts, room/wire.ts; the user, 2026-12-22): where it
// catches a body, what it holds him from, and its cuts, both teams, every class, no killer.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { DASH_COOLDOWN } from '../constants/movement';
import { KITS, ROLE } from '../kit';
import { move, spawn } from '../physics';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { BEACHHEAD, WIRED, WIRES } from '../../../test/assault';
import { join, ticks } from '../../../test/room';
import { WIRE_BELOW, WIRE_HP, WIRE_SPEED } from './data';
import { outOfWire, wireAt } from './wire';

const world = build(WIRED);
const plain = build(BEACHHEAD);
/** Facing +x. */
const EAST = -Math.PI / 2;
const body = (role: number, more: Partial<PlayerState> = {}): PlayerState => ({
  ...spawn(1, plain, 0, 0, KITS[role]),
  x: -32,
  y: 1,
  z: -30,
  yaw: EAST,
  ...more,
});
const flatSpeed = (p: PlayerState) => Math.hypot(p.vx, p.vz);

describe('where the wire catches', () => {
  it('is within `half` of the segment, under `high` over the line between its ends', () => {
    const at = (x: number, y: number, z: number) => WIRES.indexOf(wireAt(world, { x, y, z })!);
    expect(at(-32, 1, -30)).toBe(0);
    expect(at(-31.01, 1, -30)).toBe(0);
    expect(at(-30.99, 1, -30)).toBe(-1);
    expect(at(-32, 3.49, -30)).toBe(0);
    expect(at(-32, 3.5, -30)).toBe(-1);
    expect(at(-32, 1 - WIRE_BELOW - 0.01, -30)).toBe(-1);
    // Past its ends.
    expect(at(-32, 1, -41.1)).toBe(-1);
    // The slanting run's line is 1.25 m up at its middle.
    expect(at(45, 2.2, -5)).toBe(2);
    expect(at(45, 2.3, -5)).toBe(-1);
    expect(wireAt(plain, { x: -32, y: 1, z: -30 })).toBeUndefined();
  });

  it('is left by the nearer side first', () => {
    const [near, far] = outOfWire(WIRES[0], { x: -31.6, y: 1, z: -30 }, 0.5);
    expect(near).toEqual([-30.5, 1, -30]);
    expect(far).toEqual([-33.5, 1, -30]);
  });
});

describe('a body caught', () => {
  it.each(KITS.map((k, role) => [role, k]))(
    'of role %i goes at WIRE_SPEED at most, with no jump, dash, slide or hold on a wall',
    (role, kit) => {
      const p = body(role);
      // In a run at full speed, a dash's burst on.
      Object.assign(p, { vx: 12, dash: DASH_COOLDOWN - 1 });
      let seen = 0;
      for (let k = 0; k < 120 && wireAt(world, p); k++) {
        const x = p.x;
        const keys =
          KEY.FORWARD | KEY.SPRINT | [KEY.JUMP, KEY.DASH, KEY.CROUCH, 0][Math.floor(k / 2) % 4];
        move(p, { seq: 0, keys, yaw: EAST, pitch: 0 }, world, 0, [], kit);
        expect(p.x - x).toBeLessThanOrEqual(WIRE_SPEED / TICK_HZ + 1e-6);
        expect(flatSpeed(p)).toBeLessThanOrEqual(WIRE_SPEED + 1e-6);
        expect(p.ev & (EV.JUMP | EV.DOUBLE | EV.DASH | EV.SLIDE_START | EV.GRAB)).toBe(0);
        expect([MODE.GROUND, MODE.CROUCH]).toContain(p.mode);
        seen++;
      }
      // About a metre to its edge at 1.5 m/s: some 40 steps, then he is out.
      expect(seen).toBeGreaterThan(38);
      expect(wireAt(world, p)).toBeUndefined();
      const x = p.x;
      for (let k = 0; k < 30; k++) {
        move(p, { seq: 0, keys: KEY.FORWARD, yaw: EAST, pitch: 0 }, world, 0, [], kit);
      }
      expect(p.x - x).toBeGreaterThan(2);
    },
  );

  it('in the air low over it falls into it; higher he flies over', () => {
    const low = body(0, { mode: MODE.AIR, ground: false, y: 3.2, vx: 7 });
    move(low, { seq: 0, keys: 0, yaw: EAST, pitch: 0 }, world);
    expect(flatSpeed(low)).toBeCloseTo(WIRE_SPEED, 5);
    const high = body(0, { mode: MODE.AIR, ground: false, y: 3.7, vx: 7 });
    move(high, { seq: 0, keys: 0, yaw: EAST, pitch: 0 }, world);
    expect(flatSpeed(high)).toBeCloseTo(7, 5);
  });

  it('lets go of a wall and of the ninja’s chain, not of a ledge', () => {
    for (const mode of [MODE.CLING, MODE.WALLRUN, MODE.TOW, MODE.DANGLE]) {
      const p = body(ROLE.XENO, { mode, ground: false, wall: 1, vx: 6 });
      move(
        p,
        { seq: 0, keys: KEY.FORWARD | KEY.SPRINT, yaw: EAST, pitch: 0 },
        world,
        0,
        [],
        KITS[3],
      );
      expect([MODE.AIR, MODE.GROUND]).toContain(p.mode);
      expect(flatSpeed(p)).toBeLessThanOrEqual(WIRE_SPEED + 1e-6);
    }
  });
});

describe('the wire’s cuts', () => {
  /** A red ashore and a blue at the rear, both put at (x, y, z). */
  const setup = (def = WIRED) => {
    const room = new Room({ mode: 'assault', bots: 0 }, def);
    const [rc, bc] = [join(room, 'red'), join(room, 'blue')];
    room.tick();
    const of = (c: typeof rc) => room['peers'].get(c)!;
    const [red, blue] = [of(rc), of(bc)];
    room.ctf.assault!.aboard.clear();
    const put = (p: Player, x: number, y: number, z: number) => Object.assign(p.state, { x, y, z });
    put(red, -32, 1, -30);
    put(blue, 0, 1, 20);
    return { room, rc, red, blue, put };
  };

  it('take WIRE_HP a second from both teams, with no killer, down to the last', () => {
    const { room, rc, red, blue } = setup();
    const hp = red.state.hp;
    ticks(room, TICK_HZ - 1);
    expect([red.state.hp, blue.state.hp]).toEqual([hp, hp]);
    ticks(room, 1);
    expect([red.state.hp, blue.state.hp]).toEqual([hp - WIRE_HP, hp - WIRE_HP]);
    ticks(room, (hp - 1) * TICK_HZ);
    expect(red.state.down).toBeGreaterThan(0);
    expect(blue.state.down).toBeGreaterThan(0);
    expect(rc.texts.filter(m => m.t === 'frag' || m.t === 'hurt')).toEqual([]);
  });

  it('count the time in all: a step out for a moment starts no fresh second; none over it', () => {
    const { room, red, put } = setup();
    const hp = red.state.hp;
    ticks(room, TICK_HZ - 5);
    put(red, 0, 1, 0);
    ticks(room, 60);
    put(red, -32, 1, -30);
    ticks(room, 5);
    expect(red.state.hp).toBe(hp - WIRE_HP);
    put(red, -32, 6, -30);
    ticks(room, 2 * TICK_HZ);
    expect(red.state.hp).toBe(hp - WIRE_HP);
  });

  it('are none on a landing without wire', () => {
    const { room, red } = setup(BEACHHEAD);
    const hp = red.state.hp;
    ticks(room, 3 * TICK_HZ);
    expect(red.state.hp).toBe(hp);
  });
});
