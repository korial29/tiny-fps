// What crest-*.test.ts share: the checks of the camps' crests over Landfall and its seeds, cut into
// ranges of seeds so that the files run beside each other (a forest's palms take most of a second).
import { beforeAll, describe, expect, it } from 'vitest';
import { BEACH, ZED } from '../src/shared/beach';
import { PLAYER_R } from '../src/shared/constants/core';
import { mapOf } from '../src/shared/maps';
import type { WorldDef } from '../src/shared/world';
import { BARK } from '../src/client/foliage/layers';
import { INST } from '../src/client/instances/types';
import type { Instances } from '../src/client/instances/types';
import { parts } from '../src/client/jungle';
import { STRIDE } from '../src/client/mesh';
import { expand } from '../src/client/palms/build';
import { crestsAt, postOf, trunksOf } from '../src/client/landfall/crest';
import type { CrestAt } from '../src/client/landfall/crest';
import { KEEP_OUT } from '../src/client/landfall/data';
import { groundOf } from './crest-ground';

/** The palms of `t` near x and z, as drawn near the eye. */
const palmsBy = (t: Instances, x: number, z: number): number[] => {
  const some: Instances = { ...t, inst: [], near: [], far: [] };
  for (let i = 0; i < t.near.length; i++) {
    const at = t.inst.slice(i * INST, (i + 1) * INST);
    if (Math.abs(at[0] - x) < 9 && Math.abs(at[2] - z) < 9) {
      some.inst.push(...at);
      some.near.push(t.near[i]);
      some.far.push(t.far[i]);
    }
  }
  return expand(some);
};
/** How many triangles of the bark of `v` have a point in one of the boxes (x0, y0, z0, x1, y1, z1), of 45 tried on each. */
const pierced = (v: number[], boxes: number[][]) => {
  let n = 0;
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    if (Math.abs(v[i + 8] - BARK) > 0.0008) {
      continue;
    }
    for (let k = 0; k < 81; k++) {
      const [a, b] = [Math.floor(k / 9) / 8, (k % 9) / 8];
      const q = [0, 1, 2].map(
        j => v[i + j] * (1 - a - b) + v[i + STRIDE + j] * a + v[i + 2 * STRIDE + j] * b,
      );
      if (a + b <= 1 && boxes.some(c => q.every((u, j) => u > c[j] && u < c[j + 3]))) {
        n++;
        break;
      }
    }
  }
  return n;
};
/**
 * The crests of the seeds `from` to `to`, Landfall too when `from` is 0. Of the whole (Landfall and 60
 * seeds) a banner and a statue stand apart on about ten of the 35 forests, fewer than 26, and there
 * are over 30 forests and 15 beaches: `limits` is this range's share, at most `own`, at least the others.
 */
export const crestSeeds = (
  from: number,
  to: number,
  limits: { own: number; forests: number; beaches: number },
) => {
  /** A beach's camps stand on the sand, whatever its palms. */
  const maps: { name: string; def: WorldDef; at: CrestAt[]; trees?: Instances }[] = [];
  beforeAll(() => {
    for (let s = from; s <= to; s++) {
      const def = s ? mapOf('landfall', 'ctf', s) : BEACH;
      const trees = !s || def.cove?.walked ? parts(def).trees : undefined;
      maps.push({
        name: s ? `seed ${s}` : 'Landfall',
        def,
        at: crestsAt(def, trees ? trunksOf(trees) : []),
        trees: s ? trees : undefined,
      });
    }
  }, 120_000);

  describe(`the crests of the camps, seeds ${from} to ${to}`, () => {
    it('are one banner and one statue a camp, the two camps alike across the centre line but where a forest’s palms leave no such place', () => {
      let own = 0;
      for (const { name, at } of maps) {
        expect(at, name).toHaveLength(2);
        const [a, b] = at;
        for (const [p, q] of [
          [a.banner.top, b.banner.top],
          [a.statue.foot, b.statue.foot],
        ]) {
          expect(q[2], name).toBeCloseTo(ZED - p[2], 6);
          if (a.altar && Math.abs(q[0] - p[0]) > 1e-6) {
            own++;
            continue;
          }
          expect(q[0], name).toBeCloseTo(p[0], 6);
          // The lattice's triangles are not mirrored: the ground of the two differs by a little.
          expect(Math.abs(q[1] - p[1]), name).toBeLessThan(0.25);
        }
        expect([a.banner.yaw, b.banner.yaw, a.statue.yaw, b.statue.yaw]).toEqual([
          0,
          Math.PI,
          0,
          Math.PI,
        ]);
      }
      expect(own).toBeLessThanOrEqual(limits.own);
      // Both kinds of seed are among them.
      expect(maps.filter(m => m.at[0].altar).length).toBeGreaterThanOrEqual(limits.forests);
      expect(maps.filter(m => m.at[0].rock).length).toBeGreaterThanOrEqual(limits.beaches);
    });

    it('on the sand: the mast is in a pole of the tent, the rock past the wall that closes the beach', () => {
      for (const { name, def, at } of maps.filter(m => m.at[0].rock)) {
        const gy = groundOf(def);
        at.forEach(({ poles, banner, statue, rock }, team) => {
          const [[x, y, z]] = poles[0];
          const post = postOf(def.brushes, def.teams[team].base)!;
          expect(x > post.min[0] && x < post.max[0] && z > post.min[2] && z < post.max[2]).toBe(
            true,
          );
          expect(y, name).toBeLessThan(gy(x, z));
          // The cloth is over the open sand beside the tent, over no rack nor flag.
          const { rack, blade, base } = def.teams[team];
          for (const p of [rack!, blade!, base]) {
            expect(Math.abs(p[0] - banner.top[0]), name).toBeGreaterThan(banner.width / 2 + 1);
          }
          const wall = def.brushes.find(
            b => b.sheer && b.min[0] < -40 && (team ? b.max[2] < 0 : b.min[2] > ZED),
          )!;
          expect(wall.max[1]).toBeGreaterThan(statue.foot[1] + 2.1 * statue.scale);
          expect(rock![0]).toBeGreaterThan(wall.min[0]);
          expect(rock![0]).toBeLessThan(wall.max[0]);
          expect(statue.foot[1], name).toBeGreaterThan(gy(rock![0], rock![1]) + 4);
        });
      }
    });

    it('in the trees: all of it in their solid, out of a body’s reach, on the ground', () => {
      for (const { name, def, at } of maps.filter(m => m.at[0].altar)) {
        const gy = groundOf(def);
        const solid = def.brushes.filter(b => b.sheer);
        const topAt = (x: number, z: number) =>
          Math.max(
            -Infinity,
            ...solid
              .filter(b => x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2])
              .map(b => b.max[1]),
          );
        for (const { altar, poles, banner, statue } of at) {
          const [x0, y0, z0, x1, y1, z1] = altar!;
          const [bx, , bz] = banner.top;
          const boxes = [
            [bx - banner.width / 2, bz, bx + banner.width / 2, bz],
            ...poles.map(([a, b]) => [Math.min(a[0], b[0]), a[2], Math.max(a[0], b[0]), a[2]]),
          ];
          for (const [a, c, b, d] of boxes) {
            for (const q of def.cove!.walked!) {
              const [dx, dz] = [Math.max(q[0] - b, a - q[2], 0), Math.max(q[1] - d, c - q[3], 0)];
              expect(Math.hypot(dx, dz), name).toBeGreaterThan(PLAYER_R);
            }
            expect(topAt(a, c), name).toBeGreaterThan(-Infinity);
            expect(topAt(b, d), name).toBeGreaterThan(-Infinity);
          }
          // The statue at its deepest and its block, nearer the edge: in the solid, which no body enters.
          const deep = 0.52 * statue.scale;
          for (const x of [
            statue.foot[0] - statue.scale,
            x0 - 0.1,
            x1 + 0.1,
            statue.foot[0] + statue.scale,
          ]) {
            for (const z of [z0 - 0.1, z1 + 0.1, statue.foot[2] - deep, statue.foot[2] + deep]) {
              expect(topAt(x, z), name).toBeGreaterThan(-Infinity);
            }
          }
          // The solid stops the shots up to the statue's head.
          const { foot, scale } = statue;
          for (const u of [-1, 0, 1]) {
            const z = foot[2] + 0.3 * Math.sign(foot[2] - ZED / 2);
            expect(topAt(foot[0] + u * scale, z), name).toBeGreaterThan(
              foot[1] + 2.1 * scale - 0.05,
            );
          }
          // Its block and the posts' feet go into the ground, the block's top well over it.
          for (const [x, z] of [
            [x0, z0],
            [x1, z0],
            [x0, z1],
            [x1, z1],
          ]) {
            expect(y0, name).toBeLessThan(gy(x, z));
            expect(y1, name).toBeGreaterThan(gy(x, z) + 0.5);
          }
          for (const [[x, y, z]] of poles.slice(0, 2)) {
            expect(y, name).toBeLessThan(gy(x, z));
          }
          const tip = banner.top[1] - banner.height;
          expect(tip, name).toBeGreaterThan(gy(bx, bz) + 1);
        }
      }
    });

    it('in the trees: no palm’s trunk in the statue, its block or the banner', () => {
      for (const { name, at, trees } of maps.filter(m => m.trees)) {
        for (const { altar, banner, statue, poles } of at) {
          const [x, y, z] = statue.foot;
          const [bx, top] = banner.top;
          const back = poles[0][0][2];
          const boxes = KEEP_OUT.statue.map(([w, d, from, to]) =>
            [x, y, z, x, y, z].map((c, i) => c + statue.scale * [-w, from, -d, w, to, d][i]),
          );
          const cloth = [bx - 1.4, top - 6, back - 0.2, bx + 1.4, top + 0.2, back + 0.2];
          expect(pierced(palmsBy(trees!, x, z), [altar!, ...boxes]), name).toBe(0);
          expect(pierced(palmsBy(trees!, bx, back), [cloth]), name).toBe(0);
        }
      }
    });
  });
};
