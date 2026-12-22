// The open machine gun nests on the clifftop (nests.ts; the user, 2026-12-22: "add 2 machine guns").
import { describe, expect, it } from 'vitest';
import { GUN_BACK, GUN_DOWN, GUN_YAW } from '../assault/data';
import { navOf, path } from '../nav';
import { canStand } from '../physics/collision';
import { build, hidden } from '../world';
import { BAY } from './cliff';
import { CLIMBS } from './climb';
import { gy } from './ground';
import { BEACHHEAD } from './level';
import { inWire } from './wires';

const world = build(BEACHHEAD);
const A = BEACHHEAD.assault!;
const GUNS = [...A.bunkers.map(b => b.gun), ...A.nests!.map(n => n.gun)];
/** Whether the gun k bears on a runner's chest at (x, z) on the sand. */
const bears = (k: number, x: number, z: number): boolean => {
  const [gx, y, gz] = GUNS[k];
  const to: [number, number, number] = [x, gy(x, z) + 1.2, z];
  return (
    Math.abs(Math.atan2(z - gz, gx - x)) < GUN_YAW &&
    Math.atan2(y - to[1], Math.hypot(gx - x, gz - z)) < GUN_DOWN &&
    !hidden(world, [gx, y, gz], to)
  );
};

describe("the landing's nests", () => {
  it('are two, one a bunker, their gunner on his feet, their door out of the wire', () => {
    expect(A.nests!.map(n => n.of)).toEqual([0, 1]);
    for (const { gun, door } of A.nests!) {
      const [x, z] = [gun[0] + GUN_BACK, gun[2]];
      expect(canStand({ x, y: door[1] + 0.02, z }, world)).toBe(true);
      expect(canStand({ x: door[0], y: door[1], z: door[2] }, world)).toBe(true);
      expect(inWire(door[0], door[2], 0.8)).toBe(false);
      expect(inWire(x, z, 0.8)).toBe(false);
    }
  });

  it('are walked to from the rear and from every climb', () => {
    const nav = navOf(world);
    for (const { door } of A.nests!) {
      for (const from of [A.rear[0], A.rear[9], ...CLIMBS.map(c => c.top)]) {
        const end = path(nav, world, [from[0], from[1], from[2]], door).at(-1)!.to;
        expect(Math.hypot(end[0] - door[0], end[2] - door[2]), `${from} ${door}`).toBeLessThan(1);
      }
    }
  });

  it("see the sand past the seawall's gap under them, where the bunkers' guns do not", () => {
    for (const [k, z] of [
      [2, 20],
      [3, 60],
    ]) {
      const own = [73, 74, 75].filter(x => bears(k, x, z) && !bears(0, x, z) && !bears(1, x, z));
      expect(own.length, `nest ${k - 2}`).toBeGreaterThan(0);
    }
  });

  it('leave a rest ledge on each climb hidden from all four guns', () => {
    CLIMBS.forEach((c, i) => {
      const rests = c.columns
        .filter(q => q.wall > 0)
        .filter(q =>
          GUNS.every(([x, y, z]) =>
            hidden(
              world,
              [x, y, z],
              [q.x0 - 0.7, BAY.tops[i][q.wall - 1] + 1.6, (q.z0 + q.z1) / 2],
            ),
          ),
        );
      expect(rests.length, `climb ${i}`).toBeGreaterThan(1);
    });
  });
});
