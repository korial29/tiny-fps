// The trenches' mouths as they are drawn (the user, 2027-01-01: "some trench entrances have junction defects with
// the ground, empty holes"): no edge of the turned earth hangs over the ground, and nothing stands in a ramp's way.
import { describe, expect, it } from 'vitest';
import { RISES } from '../../../shared/beachhead/dig';
import { gy } from '../../../shared/beachhead/ground';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { RAMPS } from '../../../shared/beachhead/trenches';
import { createSteps } from '../../render/detail/steps';
import { STRIDE } from '../../mesh';
import { duckboards, firesteps } from './boards';
import { LEVEL } from './data';
import { cut, spoilAt, type P } from './field';
import { prints, puddles } from './mud';
import { runs } from './outline';
import { revet } from './revet';
import { clods, spoil } from './spoil';

const key = ([x, z]: P) => `${x.toFixed(4)} ${z.toFixed(4)}`;
const side = (a: P, b: P) => [key(a), key(b)].sort().join(' | ');

describe("the trenches' mouths", () => {
  it('run their banks down into the ground: no outer edge of the turned earth stands over it', () => {
    /** The sides of the drawn triangles that only one of them has. */
    const open = new Map<string, [P, P]>();
    const walls = new Set<string>();
    cut(
      t => {
        if (t.every(p => spoilAt(...p)[1] === 0)) {
          return;
        }
        t.forEach((a, i) => {
          const b = t[(i + 1) % 3];
          const k = side(a, b);
          if (!open.delete(k)) {
            open.set(k, [a, b]);
          }
        });
      },
      () => {},
      (a, b) => walls.add(side(a, b)),
    );
    const out = [...open].filter(([k]) => !walls.has(k)).map(([, e]) => e);
    expect(out.length).toBeGreaterThan(500);
    const over = out.flatMap(([a, b]) =>
      [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P, b]
        .map(([x, z]): [number, string] => [
          (spoilAt(...a)[0] + spoilAt(...b)[0]) / 2 - gy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
          key([x, z]),
        ])
        .concat([[spoilAt(...a)[0] - gy(...a), key(a)]])
        .filter(([h]) => h > 0),
    );
    expect(over).toEqual([]);
  });

  it('are clear: nothing drawn stands in the way down a ramp nor before it, no duckboard near its top', () => {
    const o = createSteps(LEVEL.tile);
    const edges: [P, P][] = [];
    spoil(o, (a, b) => edges.push([a, b]));
    revet(o, runs(edges), BEACHHEAD.sun.dir);
    [clods, puddles, prints, duckboards, firesteps].forEach(draw => draw(o));
    const bad: string[] = [];
    for (const t of o.all()) {
      for (const [name, v] of Object.entries(t) as [string, number[]][]) {
        // What is only in the shadow maps is not seen.
        for (let i = 0; name !== 'cast' && i < v.length; i += STRIDE) {
          const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
          RAMPS.forEach(([a, b], k) => {
            const [dx, dz] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
            const up = (x - b[0]) * dx + (z - b[1]) * dz;
            const [x0, z0, x1, z1] = RISES[k];
            const across = dx ? Math.abs(z - b[1]) : Math.abs(x - b[0]);
            const half = (dx ? z1 - z0 : x1 - x0) / 2;
            const l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
            const high = y - gy(x, z);
            // The splashed mud at the walls' feet aside, 0.6 m in.
            if (across < half - 0.6 && up > -l && up < 3 && high > (up > -l / 2 ? 0.1 : 0.2)) {
              bad.push(
                `${name} ramp ${k}: ${high.toFixed(2)} over ${x.toFixed(1)} ${z.toFixed(1)}`,
              );
            }
          });
        }
      }
    }
    expect([...new Set(bad)].slice(0, 20)).toEqual([]);
  });

  // Slivers of sand showed between the last planks and the bank, whose edge bulged over them (2027-01-01).
  it('close the wall up to the edge of the turned earth all along the ramps: no gap to see through', () => {
    const o = createSteps(LEVEL.tile);
    const edges: [P, P][] = [];
    spoil(createSteps(LEVEL.tile), (a, b) => edges.push([a, b]));
    revet(o, runs(edges), BEACHHEAD.sun.dir);
    const tris: number[][][] = [];
    for (const t of o.all()) {
      for (const v of [t.near, t.bare]) {
        for (let i = 0; i < v.length; i += 3 * STRIDE) {
          tris.push([0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3)));
        }
      }
    }
    const bad: string[] = [];
    let seen = 0;
    for (const [a, b] of edges) {
      const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const edge = (spoilAt(...a)[0] + spoilAt(...b)[0]) / 2;
      const ramp = RISES.some(
        ([x0, z0, x1, z1]) => x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3,
      );
      if (!ramp || edge < gy(x, z) + 0.02) {
        continue;
      }
      seen++;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [tx, tz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      // The top of what is drawn in the upright plane across the wall here.
      let top = -Infinity;
      for (const t of tris) {
        if (Math.abs(t[0][0] - x) > 3 || Math.abs(t[0][2] - z) > 3) {
          continue;
        }
        const d = t.map(p => (p[0] - x) * tx + (p[2] - z) * tz);
        for (const [i, j] of [
          [0, 1],
          [1, 2],
          [2, 0],
        ]) {
          if (d[i] * d[j] > 0 || d[i] === d[j]) {
            continue;
          }
          const k = d[i] / (d[i] - d[j]);
          const q = t[i].map((c, m) => c + (t[j][m] - c) * k);
          if (Math.hypot(q[0] - x, q[2] - z) < 0.2) {
            top = Math.max(top, q[1]);
          }
        }
      }
      if (top < edge - 0.005) {
        bad.push(`${x.toFixed(2)} ${z.toFixed(2)}: ${(edge - top).toFixed(3)}`);
      }
    }
    expect(seen).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });
});
