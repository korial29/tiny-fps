// The breath under the water, on the host: Landfall's sea and the caves' drowned tunnel alike.
import { describe, expect, it } from 'vitest';
import { BEACH } from '../beach';
import { SWUM } from '../caves/drowned.data';
import { TICK_HZ } from '../constants/core';
import { HP_MAX } from '../constants/health';
import { ROLE } from '../kit';
import { STILL } from '../physics';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, MODE } from '../types';
import type { Conn, PlayerState } from '../types';
import { BREATH, breathe, holding } from '../water/breath';

/** One of the class `role` afloat in the lagoon's deep water, driven `secs` seconds with his look at `pitch`. */
const swimmer = (role: number) => {
  const room = new Room({}, BEACH);
  const conn: Conn = { send: () => {} };
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'Ann', role }));
  const p = room['peers'].get(conn)!;
  Object.assign(p.state, STILL, {
    ...{ x: 0, y: -1.1, z: 0, vy: 0, mode: MODE.SWIM, ground: false, hp: room.kit(p).hp },
  });
  let seq = 0;
  const swim = (secs: number, pitch: number, keys: number = KEY.FORWARD): PlayerState => {
    for (let k = 0; k < secs * TICK_HZ; k++) {
      // Round and round, over the deep.
      room.receive(conn, encodeInput({ seq: seq++, keys, yaw: 0, pitch }));
      room.tick();
      [p.state.x, p.state.z] = [0, 0];
    }
    return p.state;
  };
  return { room, p, swim };
};
const HOLD = BREATH.HOLD / TICK_HZ;
const HURT = BREATH.HURT / TICK_HZ;

describe('the breath under the water', () => {
  it('drowns a marine in the sea once out of air, 1 hp at a time, through his armour', () => {
    const { p, room, swim } = swimmer(ROLE.MARINE);
    p.state.armor = 3;
    expect(swim(HOLD - 1, -1.4).hp).toBe(HP_MAX);
    expect(holding(p.state, room.world)).toBe(true);
    swim(1 + 2 * HURT + 0.5, -1.4);
    expect([p.state.hp, p.state.armor]).toEqual([HP_MAX - 2, 3]);
    swim(HP_MAX * HURT, -1.4);
    expect(p.state.down).toBeGreaterThan(0);
    // He comes back with his lungs full.
    expect(p.air).toBe(BREATH.HOLD);
  });

  it('is never spent at the surface, and comes back there', () => {
    const { p, swim } = swimmer(ROLE.MARINE);
    expect(swim(HOLD + 5, 0).hp).toBe(HP_MAX);
    expect(p.air).toBe(BREATH.HOLD);
    swim(10, -1.4);
    expect(p.air).toBeLessThan(BREATH.HOLD - 8 * TICK_HZ);
    // No key: he drifts up.
    swim(20, 0, 0);
    expect(p.air).toBe(BREATH.HOLD);
  });

  it('is not needed by a xenomorph', () => {
    const { p, room, swim } = swimmer(ROLE.XENO);
    expect(swim(HOLD + 5, -1.4).hp).toBe(room.kit(p).hp);
  });

  it('lasts the drowned tunnel with a third to spare', () => {
    let secs = 0;
    for (let k = 1; k < SWUM.length; k++) {
      secs += Math.hypot(...SWUM[k].map((v, i) => v - SWUM[k - 1][i])) / 4;
    }
    expect(secs).toBeGreaterThan(20);
    expect(secs / HOLD).toBeLessThan(2 / 3);
    expect(breathe(-50, false)).toBe(BREATH.BACK);
  });
});
