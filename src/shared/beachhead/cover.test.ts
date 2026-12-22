// What the beach's cover hides (cover.ts; the user, 2026-12-22: "make the concrete protections a
// little higher, one is easily hit behind them, even crouched"): bolts of the four machine guns, from
// their real muzzles and in their arcs, at a crouched body against each piece on the sea's side, met
// as the room meets it (plasma.ts fly(): the bolt's radius against the map and the body's cylinder,
// the same for every class). A body taken 0.15 m taller is the margin; it is 0.8 m deep.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { arc, gunBolt, gunsOf } from '../assault/gun';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { PLASMA_R } from '../constants/guns';
import { LOW_H } from '../constants/movement';
import { canStand } from '../physics/collision';
import { cylinder } from '../plasma';
import { KEY } from '../types';
import { build, ray } from '../world';
import { ARCS, BOULDERS, HEDGEHOGS } from './cover';
import { gy } from './ground';
import { BEACHHEAD } from './level';
import { WALL_RUNS, wallX } from './works';

const world = build(BEACHHEAD);
const GUNS = gunsOf(BEACHHEAD.assault!);
const SPARE = 0.15;
const GIRTH = PLAYER_R + PLASMA_R;

type Feet = { x: number; y: number; z: number };

/** The highest point over the feet `c` that gun `k` hits on a body `tall` m tall, -1 for none. */
const exposed = (k: number, c: Feet, tall: number): number => {
  const seat = GUNS[k].gun;
  const [dx, dz] = [c.x - seat[0], c.z - seat[2]];
  const l = Math.hypot(dx, dz);
  for (let v = tall - 0.01; v > 0; v -= 0.05) {
    for (let u = -0.98; u <= 0.98; u += 0.245) {
      const e = [dx - (dz / l) * u * GIRTH, c.y + v - seat[1], dz + (dx / l) * u * GIRTH];
      const look = [Math.atan2(-e[0], -e[2]), Math.asin(e[1] / Math.hypot(...e))];
      const [yaw, pitch] = arc(seat, look[0], look[1]);
      if (Math.abs(Math.sin((yaw - look[0]) / 2)) > 1e-6 || Math.abs(pitch - look[1]) > 1e-6) {
        continue;
      }
      const b = gunBolt(seat, 1, 0, yaw, pitch, 1);
      const t = cylinder([b.x, b.y, b.z], [b.dx, b.dy, b.dz], c, GIRTH, tall);
      if (t < b.left && ray(world, [b.x, b.y, b.z], [b.dx, b.dy, b.dz], t, PLASMA_R) >= t) {
        return v;
      }
    }
  }
  return -1;
};

/** The feet of a body against the piece at (x, z), backed off it along (-nx, -nz), toward the sea. */
const against = (x: number, z: number, nx = 1, nz = 0): Feet => {
  for (let d = 0.3; ; d += 0.02) {
    const [a, b] = [x - nx * d, z - nz * d];
    const c = { x: a, y: gy(a, b), z: b };
    if (canStand(c, world)) {
      return c;
    }
  }
};
/** The guns that hit a body `tall` m tall at `c`. */
const hitBy = (c: Feet, tall: number): number[] =>
  GUNS.map((_, k) => k).filter(k => exposed(k, c, tall) >= 0);

describe("the beach's cover against the four guns", () => {
  it('hides a crouched body behind each concrete barrier, and leaves a standing head in sight', () => {
    for (const [x, z, slant] of ARCS) {
      const l = Math.hypot(1, slant);
      const c = against(x, z, 1 / l, slant / l);
      expect(hitBy(c, LOW_H + SPARE), `${x} ${z}`).toEqual([]);
      expect(Math.max(...GUNS.map((_, k) => exposed(k, c, PLAYER_H))), `${x} ${z}`).toBeGreaterThan(
        PLAYER_H - 0.1,
      );
    }
  });

  it('hides a crouched body all along the seawall', () => {
    for (const [z0, z1] of WALL_RUNS) {
      for (let z = Math.max(z0, 0) + 2; z <= Math.min(z1, 120) - 2; z += 4) {
        expect(hitBy(against(wallX(z), z), LOW_H + SPARE), `${z}`).toEqual([]);
      }
    }
  });

  it('has a place behind each rock that hides a crouched body', () => {
    for (const [x, z] of BOULDERS) {
      const places = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4].flatMap(o => [z + o, z - o]);
      expect(
        places.some(at => !hitBy(against(x, at), LOW_H + SPARE).length),
        `${x} ${z}`,
      ).toBe(true);
    }
  });

  it('hides a crouched body behind a steel wedge from the guns within 20° of its front', () => {
    for (const [x, z] of HEDGEHOGS) {
      const c = against(x, z);
      const front = GUNS.map((_, k) => k).filter(k => {
        const [gx, , gz] = GUNS[k].gun;
        return Math.abs(Math.atan2(gz - z, gx - x)) < (20 * Math.PI) / 180;
      });
      const hit = hitBy(c, LOW_H + SPARE);
      expect(
        front.filter(k => hit.includes(k)),
        `${x} ${z}`,
      ).toEqual([]);
    }
  });

  it('lets a runner jump and climb over each concrete barrier, from the sea and from the land', () => {
    for (const [x, z] of ARCS) {
      for (const way of [1, -1]) {
        const from = x - 4 * way;
        const s = new Sim(Sim.at(world).p, world).put(from, gy(from, z), z);
        for (let k = 0; k < 400 && (s.p.x - x) * way < 1.5; k++) {
          s.step(
            KEY.FORWARD | KEY.SPRINT | ((x - s.p.x) * way < 2 && k % 30 < 15 ? KEY.JUMP : 0),
            (-Math.PI / 2) * way,
          );
        }
        expect((s.p.x - x) * way, `${x} ${z} way ${way}`).toBeGreaterThanOrEqual(1.5);
      }
    }
  });
});
