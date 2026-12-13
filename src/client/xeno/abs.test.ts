import { beforeAll, describe, expect, it } from 'vitest';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { rest, solve } from '../rig';
import { skeletonOf } from '../rig';
import { posed } from '../pose/report/clearance';
import { lastPose, load } from '../pose/report/run';
import { beast } from '../skin/pose';
import { marginY } from './abdomen';
import { absOf, edgeX, onSkin, perRadian, rise } from './abs';
import { backOf } from './back';
import { createFours } from './fours';
import { MELT, OBLIQUE, ROWS } from './data/abs';

const LODS = [1, 2, 3];
/** The middle of a row's block. */
const mid = ([top, foot]: number[]) => (top + foot) / 2;

/** How far along `d` from `p` the triangle (a, b, c) is, or infinity. */
const hit = (p: Vec3, d: Vec3, [a, b, c]: Vec3[]) => {
  const sub = (u: Vec3, v: Vec3) => u.map((x, i) => x - v[i]) as Vec3;
  const dot = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const x = (u: Vec3, v: Vec3): Vec3 => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const [e, f, s] = [sub(b, a), sub(c, a), sub(p, a)];
  const h = x(d, f);
  const k = dot(e, h);
  if (Math.abs(k) < 1e-12) {
    return Infinity;
  }
  const u = dot(s, h) / k;
  const q = x(s, e);
  const v = dot(d, q) / k;
  return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? Infinity : dot(f, q) / k;
};

/** The gallop's poses on all fours over a stride, the back gathered and stretched. */
const gallop = () => {
  const f = createFours();
  const p = { ...STILL, id: 1, x: 0, y: 0, z: 0, vy: 0, vz: -16, yaw: 0, pitch: 0, ground: true };
  const out: [string, ReturnType<typeof solve>][] = [];
  for (let k = 0; k < 90; k++) {
    p.z += p.vz / 60;
    f.update(p as PlayerState, 1 / 60);
    if (k > 60 && k % 4 == 0) {
      out.push([`gallop ${k}`, solve(f.apply(rest([p.x, p.y, p.z], p.yaw, skeletonOf(0, true))))]);
    }
  }
  expect(f.weight).toBeGreaterThan(0.9);
  return out;
};

// 2026-12-13, the user: "create a coherent belly with muscles", no ribs on it.
describe('the xenomorph’s abs and obliques', () => {
  beforeAll(load);

  it('is one sheet at every level of detail but far', () => {
    expect(absOf(0).w).toHaveLength(0);
    for (const lod of LODS) {
      expect(absOf(lod).t.length).toBeGreaterThan(0);
    }
  });

  it('packs three rows either side of the middle, 2 mm apart', () => {
    expect(ROWS).toHaveLength(3);
    ROWS.slice(1).forEach(([top], i) => expect(ROWS[i][1] - top).toBeLessThanOrEqual(0.002 + 1e-9));
    for (const row of ROWS) {
      const y = mid(row);
      const high = rise(edgeX(y) / 2, y);
      expect(high).toBeGreaterThan(0.01);
      // The seams under it, beside it and along the linea alba are sunk, out of the skin still.
      for (const h of [rise(0, y), rise(edgeX(y) / 2, row[1]), rise(edgeX(y) - 1e-6, y)]) {
        expect(h).toBeLessThan(0.6 * high);
        expect(h).toBeGreaterThan(0);
      }
    }
  });

  it('lays the obliques shallower than the rectus, down and in toward it', () => {
    const y = 1.1;
    const r = edgeX(y);
    const hs = Array.from({ length: 30 }, (_, i) => rise(r + 0.015 + i * 0.001, y));
    expect(Math.max(...hs)).toBeLessThan(rise(r / 2, mid(ROWS[1])) + 0.002);
    expect(OBLIQUE.climb).toBeGreaterThan(0.5);
    // Melted into the skin at its rim.
    expect(rise(0, MELT.foot[0])).toBeCloseTo(-MELT.sink, 6);
  });

  // The rectus hung rigid on the chest joint before: 1 to 3 of its rows sank in the belly, which
  // follows the spine, wherever the chest leant, and stood as wedges out of it.
  it('keeps every block out of the skin over its whole outline, whatever the spine does', () => {
    for (const lod of [1, 3]) {
      const s = beast(lod);
      const { v: rest, w, t: own } = absOf(lod);
      const from = s.d!.skin + backOf(lod).baked.w.length;
      const inside = new Set(own);
      // The vertices on the blocks and their outlines, at rest inside the rectus’ edges (moved out with the lift: 6 mm more), but for the
      // top row's outer corners, tucked under the costal margin's cord.
      const on = Array.from(w.keys()).filter(i => {
        const [x, y] = [rest[i * 6], rest[i * 6 + 1]];
        return (
          inside.has(i) &&
          Math.abs(x) <= edgeX(y) + 0.006 &&
          y < 1.3 + marginY(Math.atan2(Math.abs(x), -rest[i * 6 + 2])) - MELT.margin &&
          y <= ROWS[0][0] &&
          y >= ROWS[2][1] - 1e-6
        );
      });
      expect(on.length).toBeGreaterThan(100);
      const poses = ['idle', 'run', 'crouch', 'crawl'].map(
        move => [move, lastPose({ role: 'xeno', move, weapon: 'none' }).s] as const,
      );
      for (const [move, pose] of [...poses, ...gallop()]) {
        const v = posed(s, pose);
        const at = (i: number): Vec3 => [v[i * 6], v[i * 6 + 1], v[i * 6 + 2]];
        // The trunk's own skin: a gallop's thighs come up against the belly.
        const skin: Vec3[][] = [];
        const tris: number[][] = [];
        for (let k = 0; k < s.t.length; k += 3) {
          const c = [s.t[k], s.t[k + 1], s.t[k + 2]];
          if (s.l![k / 3] == LIMB.NONE && c.every(i => i < s.d!.skin)) {
            tris.push(c);
            skin.push(c.map(at));
          }
        }
        const ring = new Set(tris.flat());
        for (const i of on) {
          const p = at(from + i);
          // Straight in, against the normal of the trunk's nearest vertex.
          let [best, b] = [Infinity, 0];
          for (const k of ring) {
            const d = Math.hypot(v[k * 6] - p[0], v[k * 6 + 1] - p[1], v[k * 6 + 2] - p[2]);
            [best, b] = d < best ? [d, k] : [best, b];
          }
          const n = [3, 4, 5].map(k => -v[b * 6 + k]) as Vec3;
          // The skin nearest on that line: its depth under the vertex.
          let [near, hitBy] = [Infinity, skin[0]];
          for (const f of skin) {
            const d = hit(p, n, f);
            [near, hitBy] = Math.abs(d) < Math.abs(near) ? [d, f] : [near, hitBy];
          }
          expect(near, `${move} ${lod} ${rest.slice(i * 6, i * 6 + 3)}`).toBeGreaterThan(0);
          // How high it stands, square to the face the line meets, whatever the line's slant.
          const [a, e, c] = hitBy;
          const out = unit(
            cross(e.map((x, k) => x - a[k]) as Vec3, c.map((x, k) => x - a[k]) as Vec3),
          );
          const high = near * Math.abs(out.reduce((sum, x, k) => sum + x * n[k], 0));
          expect(high, `${move} ${lod}`).toBeLessThan(0.03);
        }
      }
    }
  });

  it('leaves the waist’s and the hips’ widths as they were, within 5 mm', () => {
    for (const y of [1.03, 1.12, 1.16]) {
      const half = (on: boolean) =>
        Math.max(
          ...Array.from({ length: 60 }, (_, i) => {
            const a = 1 + i * 0.02;
            const up = on ? Math.max(0, rise(a * perRadian(y), y)) : 0;
            return onSkin(a, y, up)[0];
          }),
        );
      expect(2 * (half(true) - half(false)), `${y}`).toBeLessThan(0.005);
    }
  });
});
