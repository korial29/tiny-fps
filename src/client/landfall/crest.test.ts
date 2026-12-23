// Who holds Landfall's camps (crest.ts): one banner and one statue each, hung and stood on
// something, on Landfall and on the maps drawn from a seed, where no player gets to the statue.
import { beforeAll, describe, expect, it } from 'vitest';
import { BEACH, CAMP, EDGE, ZED } from '../../shared/beach';
import { PLAYER_H, PLAYER_R } from '../../shared/constants/core';
import { KITS, ROLE } from '../../shared/kit';
import { mapOf } from '../../shared/maps';
import { ground, raise } from '../../shared/relief';
import { KEY } from '../../shared/types';
import { build } from '../../shared/world';
import type { World, WorldDef } from '../../shared/world';
import { SOUTH, Sim, WEST } from '../../../test/pilot';
import { CREST_ROLES } from '../emblem/crests';
import type { Crests } from '../emblem/crests';
import { BARK } from '../foliage/layers';
import { INST } from '../instances/types';
import type { Instances } from '../instances/types';
import { parts } from '../jungle';
import { STRIDE } from '../mesh';
import { expand } from '../palms/build';
import { drive } from '../render/tasks';
import { crest, crestsAt, postOf, trunksOf } from './crest';
import type { CrestAt } from './crest';
import { KEEP_OUT } from './data';
import landfall from './landfall';

const NOBODY: Crests = [[], []];
const NO_TREES = { inst: [] as number[] };
/** Landfall and 60 of its seeds, a forest one with its palms (parts() takes most of a second; a beach's camps stand on the sand, whatever its palms). */
const maps: { name: string; def: WorldDef; at: CrestAt[]; trees?: Instances }[] = [];
beforeAll(() => {
  maps.push({ name: 'Landfall', def: BEACH, at: crestsAt(BEACH, trunksOf(parts(BEACH).trees)) });
  for (let s = 1; s <= 60; s++) {
    const def = mapOf('landfall', 'ctf', s);
    const trees = def.cove?.walked && parts(def).trees;
    maps.push({ name: `seed ${s}`, def, at: crestsAt(def, trees ? trunksOf(trees) : []), trees });
  }
}, 120_000);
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
const groundOf = (def: WorldDef) => {
  const w = { relief: raise(def.relief!) } as World;
  return (x: number, z: number) => ground(w, x, z);
};
/** The lowest and highest of every k-th number of a mesh's vertices, from the first of them given. */
const span = (v: number[], k: number) => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = k; i < v.length; i += STRIDE) {
    [lo, hi] = [Math.min(lo, v[i]), Math.max(hi, v[i])];
  }
  return [lo, hi];
};

describe('the crests of the beach’s camps', () => {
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
    // A banner and a statue each: about ten of the 35 forests.
    expect(own).toBeLessThan(26);
    // Both kinds of seed are among them.
    expect(maps.filter(m => m.at[0].altar).length).toBeGreaterThan(30);
    expect(maps.filter(m => m.at[0].rock).length).toBeGreaterThan(15);
  });

  it('on the sand: the mast is in a pole of the tent, the rock past the wall that closes the beach', () => {
    for (const { name, def, at } of maps.filter(m => m.at[0].rock)) {
      const gy = groundOf(def);
      at.forEach(({ poles, banner, statue, rock }, team) => {
        const [[x, y, z]] = poles[0];
        const post = postOf(def.brushes, def.teams[team].base)!;
        expect(x > post.min[0] && x < post.max[0] && z > post.min[2] && z < post.max[2]).toBe(true);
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
    // The rock and the statue as drawn: all of it past the wall.
    const v = crest(BEACH, [[ROLE.HUNTER], []], NO_TREES);
    const z = Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 2]);
    const [near, far] = [z.filter(c => c < 230), z.filter(c => c >= 230)];
    expect(near.length).toBeGreaterThan(1000);
    expect(Math.min(...far)).toBeGreaterThan(ZED - EDGE.cape);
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
          expect(topAt(foot[0] + u * scale, z), name).toBeGreaterThan(foot[1] + 2.1 * scale - 0.05);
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

  it('are out of every class’s reach on the sand: the statue past the wall, the cloth over a jump', () => {
    const w = build(BEACH);
    const gy = groundOf(BEACH);
    const [{ banner }] = crestsAt(BEACH, []);
    const [cx, top, cz] = banner.top;
    let [far, head] = [0, 0];
    for (const kit of KITS) {
      // At the statue from the sand, from the top of the rocks before it and from the sea.
      for (const [x, y, z, yaw] of [
        [52, gy(52, 245), 245, SOUTH],
        [66, gy(66, 254) + 4, 254, SOUTH],
        [47, gy(47, 251) + 4, 251, SOUTH],
        [20, 0, 250, SOUTH],
        [20, 0, 250, (SOUTH + WEST) / 2],
      ]) {
        const s = Sim.at(w);
        s.kit = kit;
        s.put(x, y, z, yaw);
        for (let n = 0; n < 240; n++) {
          const keys = (n % 24 < 2 ? KEY.JUMP : 0) | (n % 60 === 30 ? KEY.DASH : 0);
          s.step(KEY.FORWARD | KEY.SPRINT | keys, yaw);
          far = Math.max(far, s.p.z);
        }
      }
      // Under the cloth, a jump from the sand (the ninja's and the xeno's second one in the air brushes its foot).
      for (const from of [4, 8, 12, 16]) {
        const s = Sim.at(w);
        s.kit = kit;
        s.put(cx, gy(cx, cz + 3), cz + 3, 0);
        for (let n = 0; n < 90; n++) {
          s.step(KEY.FORWARD | (n === from ? KEY.JUMP : 0), 0);
          if (Math.abs(s.p.z - cz) < 1.5) {
            head = Math.max(head, s.p.y + PLAYER_H);
          }
        }
      }
    }
    expect(far).toBeGreaterThan(255);
    expect(far).toBeLessThanOrEqual(ZED - EDGE.cape);
    expect(head).toBeGreaterThan(CAMP + PLAYER_H + 0.5);
    expect(head).toBeLessThan(top - banner.height);
  });

  it('are none on the tactics’ open maps, nor on the landing’s whatever the pair', async () => {
    expect(crestsAt({ ...BEACH, open: {} as WorldDef['open'] }, [])).toEqual([]);
    const beachhead = mapOf('landfall', 'assault');
    expect(beachhead.assault).toBeDefined();
    expect(crestsAt(beachhead, [])).toEqual([]);
    const [bare, held] = [
      await drive(landfall(beachhead, NOBODY)),
      await drive(landfall(beachhead, CREST_ROLES)),
    ];
    expect(held.land.length).toBe(bare.land.length);
    expect(held.land.every((c, i) => c === bare.land[i])).toBe(true);
  });

  it('follow the pair: nothing for nobody, each camp its own faction, the rest of the scenery as it was', async () => {
    const [bare, full] = [
      await drive(landfall(BEACH, NOBODY)),
      await drive(landfall(BEACH, CREST_ROLES)),
    ];
    const added = crest(BEACH, CREST_ROLES, bare.instances!);
    expect(crest(BEACH, NOBODY, bare.instances!)).toEqual([]);
    expect(added.every(Number.isFinite)).toBe(true);
    // Last in the land, after everything that was there.
    expect(full.land.length).toBe(bare.land.length + added.length);
    expect(bare.land.every((c, i) => c === full.land[i])).toBe(true);
    // Any two factions, in either kind of camp.
    for (const def of [BEACH, maps.find(m => m.at[0].altar)!.def]) {
      for (const a of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
        const n = crest(def, [[a], [a]], NO_TREES).length / STRIDE;
        expect(n).toBeGreaterThan(5000);
        expect(n).toBeLessThan(25_000);
      }
    }
    // One side alone (survival's): its half of them.
    const red = crest(BEACH, [[ROLE.HUNTER], []], bare.instances!);
    expect(added.slice(0, red.length)).toEqual(red);
    expect(span(red, 2)[0]).toBeGreaterThan(200);
  });
});
