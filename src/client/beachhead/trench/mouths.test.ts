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
});
