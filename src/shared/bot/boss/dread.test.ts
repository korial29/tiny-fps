// Red's bots against the Dreadnought (bot/boss/dread.ts): round to its back, in to its hull and out of its
// foot's reach, and the way out of each act it tells, heeded or not.
import { describe, expect, it } from 'vitest';
import { player } from '../../../../test/snapshot';
import { ACT } from '../../boss/data';
import { DREAD_LAIRS, GUN, MISSILES, SLAM, STOMP } from '../../boss/dread/data';
import { ringR } from '../../boss/dread/ring';
import { mapOf } from '../../maps';
import { forward } from '../../physics';
import { KEY } from '../../types';
import type { PlayerState } from '../../types';
import { build, hidden } from '../../world';
import type { World } from '../../world';
import { flat } from '../geometry';
import type { Seen } from '../types';
import { DREAD_BLADES, DREAD_GUNS, DREAD_OUT, DWELT, ORB_JUMP } from './data';
import { beamNear, dreadDodge, dreadSpot, missileDodge } from './dread';
import type { Machine } from './dread';
import { wits } from './jarl';

const [ax, ay, az] = DREAD_LAIRS.highline.arena;
const def = mapOf('highline', 'boss', undefined, 'dreadnought');
const world = build(def);
/** Nowhere to hide. */
const bare = build({ ...def, brushes: [] });
/** It looks at -z, the arena's middle its place. */
const him = { ...player(1), x: ax, y: ay, z: az, yaw: 0 } as PlayerState;
const red = (dx: number, dz: number, over: Partial<PlayerState> = {}) =>
  ({ ...player(0), x: ax + dx, y: ay, z: az + dz, ground: true, ...over }) as PlayerState;
const machine = (act: number, over: Partial<Machine['dread']> = {}): Machine => ({
  ...{ act, t: 30 },
  dread: { line: 0, arc: 0, turn: 0, twin: false, rings: [], dwell: new Map(), ...over },
});

const after = (
  m: Machine,
  p: PlayerState,
  { roll = 0, now = 30, w: on = world }: { roll?: number; now?: number; w?: World } = {},
) => {
  const w = wits();
  const go = (t: number) =>
    dreadDodge(
      ...([w, on, p, him, m, t, { react: 10, duck: 0.2 }] as const),
      ...([() => roll, () => true] as const),
    );
  go(0);
  const { way, keys } = go(now);
  return { keys, to: way === undefined ? undefined : (forward(way) as [number, number]) };
};

describe('the bots against the Dreadnought', () => {
  const seen = (state: PlayerState, id = 2): Seen => ({ id, team: 0, bot: true, state }) as Seen;
  const it1 = seen(him, 1);

  it('stand behind it, the blades at its hull, the guns off it', () => {
    const blade = seen(red(0, 6, { ammo: 0, wield: true }));
    const gun = seen(red(0, 12, { ammo: 9 }));
    const at = (me: Seen, m = machine(ACT.FIGHT)) => {
      const [x, , z] = dreadSpot(me, [me], it1, m);
      expect(z).toBeGreaterThan(az);
      return flat(x, z, ax, az);
    };
    expect(at(blade)).toBeCloseTo(DREAD_BLADES);
    expect(at(gun)).toBeCloseTo(DREAD_GUNS);
    // Too long at its feet, or its laser out.
    expect(at(blade, machine(ACT.FIGHT, { dwell: new Map([[2, DWELT + 1]]) }))).toBeCloseTo(
      DREAD_OUT,
    );
    expect(DREAD_OUT).toBeGreaterThan(STOMP.from);
    expect(at(blade, machine(ACT.BEAM))).toBeCloseTo(DREAD_GUNS);
  });

  it('go round it, never through it', () => {
    const blade = seen(red(0.2, -5, { ammo: 0, wield: true }));
    const [x, , z] = dreadSpot(blade, [blade], it1, machine(ACT.FIGHT));
    expect(Math.abs(x - ax)).toBeGreaterThan(2);
    expect(z).toBeLessThan(az + 2);
  });

  it('run behind a cover from the gun, else on ahead of its line, and stand once it has passed', () => {
    // Turning left (positive), the line right of him yet: he goes to its left, west.
    const sweep = { line: -0.4, arc: 1.2, turn: 0.01 };
    const { to } = after(machine(ACT.SPRAY, sweep), red(0, -8), { w: bare });
    expect(to![0]).toBeLessThan(-0.9);
    expect(after(machine(ACT.SPRAY, { ...sweep, line: 0.5 }), red(0, -8)).to).toBeUndefined();
    const [dx, dz] = after(machine(ACT.SPRAY, sweep), red(0, -8)).to!;
    const muzzle: [number, number, number] = [ax, ay + GUN.y, az];
    expect([2, 4].some(k => hidden(world, muzzle, [ax + dx * k, ay + 1.08, az - 8 + dz * k]))).toBe(
      true,
    );
  });

  it('step back from its foot, aside from its charge, off its missiles’ marks', () => {
    expect(after(machine(ACT.STOMP_WIND), red(0, 2)).to![1]).toBeGreaterThan(0.9);
    expect(after(machine(ACT.STOMP_WIND), red(0, 8)).to).toBeUndefined();
    expect(after(machine(ACT.RAM_WIND), red(0.5, -9)).to![0]).toBeGreaterThan(0.9);
    expect(after(machine(ACT.RAM_WIND), red(4, -9)).to).toBeUndefined();
    const mark = [{ x: ax, y: ay, z: az - 6, t: 40 }];
    const off = (t: number) =>
      missileDodge(red(0.5, -6), mark, { ...machine(ACT.MISSILES), t }, 10, () => true);
    expect(off(MISSILES.ticks - 2)).toBeUndefined();
    expect(off(30)).toBeDefined();
  });

  it('jump the ring as it comes, and crouch under the beam while it passes', () => {
    const ring = (t: number) =>
      machine(ACT.FIGHT, { rings: [{ x: ax, y: ay, z: az, t, met: new Set() }] });
    const p = red(0, -ringR(60));
    expect(after(ring(60 - ORB_JUMP), p).keys).toBe(KEY.JUMP);
    expect(after(ring(5), p).keys).toBe(0);
    expect(SLAM.h).toBeLessThan(0.6);
    const beam = { turn: 0.02, arc: 3 };
    const down = red(0, -8);
    expect(after(machine(ACT.BEAM, { ...beam, line: -0.2 }), down).keys).toBe(KEY.CROUCH);
    expect(after(machine(ACT.BEAM, { ...beam, line: -1.5 }), down).keys).toBe(0);
    expect(beamNear(down, him, { ...machine(ACT.BEAM).dread, ...beam, line: Math.PI - 0.2 })).toBe(
      false,
    );
    expect(
      beamNear(down, him, { ...machine(ACT.BEAM).dread, ...beam, line: Math.PI - 0.2, twin: true }),
    ).toBe(true);
  });

  it('see it only after their reaction, and heed it by one roll', () => {
    expect(after(machine(ACT.STOMP_WIND), red(0, 2), { now: 5 }).to).toBeUndefined();
    expect(after(machine(ACT.STOMP_WIND), red(0, 2), { roll: 0.99 }).to).toBeUndefined();
  });
});
