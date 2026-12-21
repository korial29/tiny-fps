// The jump ramps of the generated Tranquilities (kickers.ts; the user, 2026-12-21): how many, what
// they keep off, and each one flown with the real physics, on foot and in a rover.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { rover, run } from '../../../../test/slope';
import { KICK_H, S } from '../../moon/cracks';
import { MOON } from '../../moon';
import { ground } from '../../relief';
import { KEY } from '../../types';
import { build } from '../../world';
import type { WorldDef } from '../../world';
import { LANE_CLEAR, RAMP_LANE } from './data';
import { moonOf } from '.';

const maps = Array.from({ length: 100 }, (_, k) => 1 + k * 7919).flatMap(s => {
  const def = moonOf(s);
  return def ? [[s, def] as const] : [];
});
const ramps = (def: WorldDef) => def.crater!.rift.spec.kickers;
const toBox = (x: number, z: number, [x0, z0, x1, z1]: readonly number[]) =>
  Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));

describe("a generated Tranquility's jump ramps", () => {
  it('stand by the cracks of nearly every seed: two a half or more, four on most, six at most', () => {
    const counts = maps.map(([, d]) => ramps(d).length).sort((a, b) => a - b);
    // A seed with one short crack, or none clear of the lanes, has no room for two.
    expect(counts.filter(n => n < 2).length).toBeLessThanOrEqual(6);
    expect(counts[50]).toBeGreaterThanOrEqual(4);
    expect(counts.at(-1)).toBeLessThanOrEqual(6);
    expect(new Set(maps.map(([, d]) => JSON.stringify(ramps(d)))).size).toBeGreaterThan(90);
  });

  it("rise as the hand-made map's, the same on blue's half", () => {
    for (const [s, def] of maps) {
      const at = def.relief!.at;
      for (const [rx, rz, ux, uz] of ramps(def)) {
        // The highest of the lattice's nodes at its top, 2 m short of its point.
        const top = [-3, -2, -1, 0, 1, 2, 3]
          .map(b => [rx - 2 * ux - b * uz, 140 + rz - 2 * uz + b * ux])
          .filter(([x, z]) => !(x % 4) && !(z % 4));
        expect(top.length, `seed ${s}`).toBeGreaterThan(0);
        const h = Math.max(...top.map(([x, z]) => at(x, z)));
        expect(h, `seed ${s}, ${rx}, ${rz}`).toBeGreaterThan(KICK_H - 0.05);
        for (const [x, z] of top) {
          expect(at(x, 280 - z)).toBe(at(x, z));
        }
      }
    }
  });

  it('keep off the lanes, the level ground, the rocks, the shelves, the packs and the spawns', () => {
    for (const [s, def] of maps) {
      const { rift, flats, strips, crags, pillars, bowls } = def.crater!;
      const points = [
        ...def.packs!,
        ...def.ammo!,
        ...def.cells!,
        ...def.vests!,
        ...def.teams.flatMap(t => t.spawns),
      ].filter(p => p[2] > 140);
      for (const [n, box] of rift.kickerRects.entries()) {
        const why = `seed ${s}, ramp at ${ramps(def)[n]}`;
        const [rx, rz, ux, uz] = ramps(def)[n];
        for (const [x0, z0, x1, z1] of [...flats, ...strips]) {
          // From its raised nodes, 2 to 6 m short of its point.
          const near = [-6, -2].flatMap(a =>
            [-1, 1].map(b => toBox(rx + a * ux - b * uz, rz + a * uz + b * ux, [x0, z0, x1, z1])),
          );
          expect(Math.min(...near), why).toBeGreaterThan(4);
        }
        for (const [x, , z] of points) {
          expect(toBox(x, z - 140, box), why).toBeGreaterThan(1);
        }
        for (const c of crags) {
          expect(toBox(c.at[0], c.at[2] - 140, box), why).toBeGreaterThan(1.3 * c.R);
        }
        for (const [x0, z0, x1, z1] of pillars) {
          const apart = Math.hypot(
            Math.max(x0 - box[2], box[0] - x1, 0),
            Math.max(z0 - 140 - box[3], box[1] - z1 + 140, 0),
          );
          expect(apart, why).toBeGreaterThanOrEqual(1);
        }
        for (const [x, z, r] of bowls.filter(b => b[4] && b[1] > 140)) {
          expect(toBox(x, z - 140, box), why).toBeGreaterThan(r);
        }
        // The bots' lanes, red's way out by crossing: door, trunk, turn, start.
        for (const [{ from, legs }] of def.routes!) {
          const line = [[from[0], from[2]], ...legs.slice(0, 3).map(l => [l.to[0], l.to[1]])];
          line.slice(1).forEach(([x1, z1], i) => {
            const [x0, z0] = line[i];
            for (let t = 0; t <= 1; t += 0.02) {
              const d = toBox(x0 + t * (x1 - x0), z0 + t * (z1 - z0) - 140, box);
              expect(d, why).toBeGreaterThan(Math.min(RAMP_LANE, LANE_CLEAR) - 0.05);
            }
          });
        }
      }
    }
  });

  it('are flown by a runner, a sprint and a jump, and by a rover, both sides, over the crack', () => {
    expect(maps[0][1].rovers).toEqual(MOON.rovers);
    const failed: string[] = [];
    for (const [s, def] of maps.slice(0, 24)) {
      const w = build(def);
      const { gap } = def.crater!.rift;
      for (const [rx, rz, ux, uz] of ramps(def)) {
        const open = (a: number) =>
          gap(Math.floor((rx + a * ux) / S), Math.floor((rz + a * uz) / S));
        let edge = -4;
        while (!open(edge)) {
          edge += 0.05;
        }
        let over = edge;
        while (open(over)) {
          over += 0.05;
        }
        for (const side of [1, -1]) {
          const why = `seed ${s}, ${rx}, ${rz} way ${ux}, ${uz}, side ${side}`;
          const yaw = toward(0, 0, ux, side * uz);
          const put = (a: number) => [rx + a * ux, 140 + side * (rz + a * uz)] as const;
          const along = (p: { x: number; z: number }) =>
            (p.x - rx) * ux + (side * (p.z - 140) - rz) * uz;
          // On foot from 10 m back, the jump 1 to 3 m short of the edge (a body leaves the ground
          // where the slope ends): one of them lands past the crack, never under the floor.
          const runner = [2, 1, 3].some(off => {
            const [x, z] = put(edge - 10);
            const me = Sim.at(w).put(x, Math.max(ground(w, x, z), 0) + 0.05, z, yaw);
            me.settle();
            me.low = Infinity;
            let jumped = false;
            me.until(
              p => along(p) > over + 0.3 && p.ground,
              p => {
                const go = !jumped && p.ground && along(p) > edge - off;
                jumped ||= go;
                return KEY.FORWARD | KEY.SPRINT | (go ? KEY.JUMP : 0);
              },
              yaw,
              300,
            );
            return me.p.ground && along(me.p) > over && me.low > -0.6;
          });
          // At the wheel from as far as 20 m back, on unbroken ground.
          const driver = [20, 16, 12, 9].some(back => {
            for (let a = 2; a <= back; a++) {
              if (ground(w, ...put(edge - a)) < -1) {
                return false;
              }
            }
            const car = rover(w, ...put(edge - back), yaw);
            let fell = false;
            for (let k = 0; k < 400 && !fell && along(car) < over + 4; k++) {
              fell = run(car, w, 1, KEY.FORWARD, yaw);
            }
            return !fell && along(car) >= over + 3.5 && car.y > -0.5;
          });
          if (!runner || !driver) {
            failed.push(`${why}: ${runner ? '' : 'on foot '}${driver ? '' : 'rover'}`);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);
});
