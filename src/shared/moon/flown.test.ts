import { describe, expect, it } from 'vitest';
import { NORTH, Sim, toward } from '../../../test/pilot';
import { MOON, WEST_GAP } from '../moon';
import { KEY } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import { world, teams, RILLE0, RILLE1, HALF } from '../../../test/moon';

/** A world, the same but for the gravity. */
const withGravity = (gravity: number): WorldDef => ({ ...MOON, gravity });

describe('MOON, flown with the real physics', () => {
  /**
   * A run at the west spur from the field, a jump at the lip, optionally a dash and a double jump
   * the given steps later: whether the player ends on the blue lip, standing, without having fallen.
   */
  const crosses = (
    gravity: number,
    o: { sprint: boolean; edge: number; dash?: number; dbl?: number },
  ) => {
    const w = build(withGravity(gravity));
    const s = Sim.at(w).put(18, 0, 169, NORTH);
    const lip = RILLE1 - (RILLE1 - RILLE0 - WEST_GAP) / 2;
    let t = -1;
    for (let k = 0; k < 900; k++) {
      let keys = KEY.FORWARD | (o.sprint ? KEY.SPRINT : 0);
      if (t < 0 && s.p.ground && s.p.z <= lip + o.edge) {
        t = k;
        keys |= KEY.JUMP;
      } else if (t >= 0) {
        keys |= (k - t === o.dash ? KEY.DASH : 0) | (k - t === o.dbl ? KEY.JUMP : 0);
      }
      s.step(keys, NORTH);
      if (t >= 0 && k > t + 3 && s.p.ground) {
        break;
      }
      if (s.p.y < -3) {
        break;
      }
    }
    return s.p.ground && s.p.y === 0 && s.p.z < 140 && s.low > -1;
  };

  it('is crossed at half gravity by a sprint and a jump from the lip', () => {
    // A jump from the last 0.2 m before the edge lands on the far lip (a body is 0.8 m wide).
    for (const edge of [0.2, 0.1, 0]) {
      expect(crosses(0.5, { sprint: true, edge }), `edge ${edge}`).toBe(true);
    }
  });

  it('is not crossed at half gravity by a run and a jump, with no sprint, nor by a sprint jumped 0.5 m early', () => {
    expect(crosses(0.5, { sprint: false, edge: 0.2 })).toBe(false);
    expect(crosses(0.5, { sprint: true, edge: 0.5 })).toBe(false);
  });

  it('is crossed at half gravity with a sprint, a jump and a dash, which forgives a jump 0.5 m early', () => {
    let some = false;
    for (let d = 1; d < 40; d += 2) {
      some ||= crosses(0.5, { sprint: true, edge: 0.5, dash: d });
    }
    expect(some).toBe(true);
  });

  it('is not crossed at full gravity by a sprint and a jump, alone, with a dash or with a double jump', () => {
    for (const edge of [0.4, 0.2, 0]) {
      expect(crosses(1, { sprint: true, edge }), `plain, ${edge}`).toBe(false);
      for (let d = 1; d < 80; d += 3) {
        expect(crosses(1, { sprint: true, edge, dash: d }), `dash ${d}`).toBe(false);
        expect(crosses(1, { sprint: true, edge, dbl: d }), `double ${d}`).toBe(false);
      }
    }
  });

  /**
   * Walks to within `jd` of a point on a top, then jumps and steers in the air: forward or back so
   * as to land on the point, as a player does. Returns the steps taken, -1 if it never stands there.
   */
  const flyTo = (s: Sim, [x, y, z]: [number, number, number], jd = 99, r = 1.2) =>
    s.until(
      p => p.ground && Math.abs(p.y - y) < 1e-3 && Math.hypot(p.x - x, p.z - z) < r,
      p => {
        const d = Math.hypot(x - p.x, z - p.z);
        if (p.ground) {
          return KEY.FORWARD | (d < jd ? KEY.JUMP : 0);
        }
        const v = (p.vx * (x - p.x) + p.vz * (z - p.z)) / (d || 1);
        const t = Math.max(
          (p.vy + Math.sqrt(Math.max(p.vy ** 2 + 2 * HALF * (p.y - y), 0))) / HALF,
          0.05,
        );
        return v * t < d - 0.3 ? KEY.FORWARD : v * t > d + 0.3 ? KEY.BACK : 0;
      },
      p => toward(p.x, p.z, x, z),
      400,
    );

  it('crosses the east stones at half gravity, up and down, never falling', () => {
    const s = Sim.at(world).put(128.5, 0, 150, NORTH);
    // Red lip, stone 1.2 m, stone 2.4 m, stone 1.2 m, the blue floor.
    for (const to of [
      [128.5, 1.2, 145],
      [132.5, 2.4, 140],
      [128.5, 1.2, 135],
      [128.5, 0, 129],
    ] as [number, number, number][]) {
      expect(flyTo(s, to), `to ${to}`).toBeGreaterThanOrEqual(0);
    }
    expect(s.low).toBeGreaterThan(-1);
  });

  it('cannot take the 2.4 m stone from the floor at full gravity in one jump, nor the bridge walls away', () => {
    const s = Sim.at(build(withGravity(1))).put(132.5, 0, 150, NORTH);
    s.until(p => p.ground, 0);
    const k = s.until(
      p => p.y >= 2.39,
      p => KEY.FORWARD | (p.ground ? KEY.JUMP : 0),
      NORTH,
      40,
    );
    expect(k).toBe(-1);
  });

  it('walks over the central bridge from the red field to the blue one, and drops no one', () => {
    const s = Sim.at(world).put(80, 0, 160, NORTH);
    expect(s.goTo(80, 120, { r: 0.3 })).toBeGreaterThan(0);
    expect(s.p.y).toBe(0);
    expect(s.low).toBe(0);
  });

  it('can reach the basic weapons directly from nearby spawns without jumping', () => {
    for (const { spawns, rack, blade } of teams) {
      for (const point of [rack!, blade!]) {
        const [x, y, z, yaw] = spawns.reduce((near, spawn) =>
          Math.hypot(spawn[0] - point[0], spawn[2] - point[2]) <
          Math.hypot(near[0] - point[0], near[2] - point[2])
            ? spawn
            : near,
        );
        const s = Sim.at(world).put(x, y, z, yaw);
        expect(s.goTo(point[0], point[2], { r: 0.5 })).toBeGreaterThan(0);
        expect(s.p.y).toBe(point[1]);
      }
    }
  });
});
