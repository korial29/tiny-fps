import { describe, expect, it } from 'vitest';
import { FRAME, ISLETS, SPIRES, STEPS, isletOf, walked } from '../../shared/beach';
import { gapAt, SLACK } from '../../../test/rockgap';
import { PLAYER_R, SWIM_DEPTH } from '../../shared/constants/core';
import { STRIDE } from '../mesh';
import { FOOT } from './data';
import { islets, rings, spires } from './islet';

const [stepsMesh, spiresMesh] = [islets(walked), spires(walked)];
const forms = [
  ...STEPS.map(l => ({ l, o: stepsMesh, all: [...ISLETS, ...STEPS] })),
  ...SPIRES.map(l => ({ l, o: spiresMesh, all: SPIRES })),
];

/** Distance over outline of a point from a form's centre. */
const ratio = (l: number[], x: number, z: number) => {
  const [dx, dz] = [x - l[0], z - l[1]];
  const d = Math.hypot(dx, dz);
  return d < 1e-6 ? 0 : d / isletOf(l).outline(dx / d, dz / d);
};

/** The drawn vertices of a form (those nearest to it among its mesh's forms): [height, ratio]. */
const rel = (o: number[], l: number[], all: number[][]) => {
  const out: number[][] = [];
  for (let i = 0; i < o.length; i += STRIDE) {
    const r = ratio(l, o[i], o[i + 2]);
    if (r > 0 && all.every(m => m === l || ratio(m, o[i], o[i + 2]) >= r)) {
      out.push([o[i + 1], r]);
    }
  }
  return out;
};

/** How wide the form is on average, as a share of its outline, from y0 to y1 (a few fallen blocks barely move it). */
const widest = (vs: number[][], y0: number, y1: number) => {
  const r = vs.filter(v => v[0] >= y0 && v[0] <= y1).map(v => v[1]);
  return r.reduce((a, b) => a + b, 0) / Math.max(1, r.length);
};

describe('Landfall islets', () => {
  it("has no pointed base: as wide at the water as up the walls, wider under a swimmer's feet", () => {
    for (const { l, o, all } of forms) {
      const half = (FRAME.water + isletOf(l).mid) / 2;
      const vs = rel(o, l, all);
      const wall = widest(vs, half - 0.4, half + 0.4);
      const atWater = widest(vs, FRAME.water - 0.5, FRAME.water + 0.5);
      // The walls go straight down to FOOT (the user, 2026-12-11: the rocks' hitbox); the foot swells below.
      const under = widest(vs, FRAME.water + FOOT - 2, FRAME.water + FOOT - 0.9);
      expect(atWater, `form ${l[4]} at the water`).toBeGreaterThanOrEqual(wall - 0.02);
      expect(under, `form ${l[4]} under the water`).toBeGreaterThan(atWater);
    }
  });

  it('keeps the drawn walls within the outline the boxes follow', () => {
    for (const { l, o } of forms) {
      const { outline } = isletOf(l);
      for (let i = 0; i < o.length; i += STRIDE) {
        const [dx, dz] = [o[i] - l[0], o[i + 2] - l[1]];
        const d = Math.hypot(dx, dz);
        const r = outline(dx / d, dz / d);
        // Only the vertices this form owns: not another's, nor a fallen block's (past 1.3 outlines).
        if (o[i + 1] > 0.5 && d > 1e-6 && d / r < 1.3) {
          expect(d, `form ${l[4]}`).toBeLessThan(r + 0.15);
        }
      }
    }
  });

  // The user (2026-12-10): the feet spread into a mound under the water; a foot now ends about a
  // third wider at the bed than at the water, and still goes into the bed all round.
  it('ends its foot about 1.2 to 1.6 times as wide at the bed as where it starts (FOOT), into the bed', () => {
    for (const l of [...ISLETS, ...STEPS, ...SPIRES]) {
      const rs = rings(l, 12, walked);
      const at = (p: number[]) => Math.hypot(p[0] - l[0], p[2] - l[1]);
      const bed = rs[rs.length - 1];
      // The foot's ring nearest FOOT, where it starts (past the top's centre and its rounded edge).
      const water = rs
        .slice(4, -1)
        .reduce((a, b) =>
          Math.abs(b[0][1] - FRAME.water - FOOT) < Math.abs(a[0][1] - FRAME.water - FOOT) ? b : a,
        );
      const ratios = bed.map((p, j) => at(p) / at(water[j]));
      const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
      expect(Math.max(...ratios), `form ${l[4]}`).toBeLessThan(1.7); // (1.5 before the walls went down to FOOT, 2026-12-11)
      expect(mean, `form ${l[4]}`).toBeGreaterThan(1);
      expect(mean, `form ${l[4]}`).toBeLessThan(1.6); // (1.4 before FOOT went down, 2026-12-11)
      for (const p of bed) {
        expect(p[1], `form ${l[4]} under the bed`).toBeLessThan(walked(p[0], p[2]) - 0.3);
      }
    }
  });

  // The user (2026-12-11): a swimmer went up to a metre into the islets' feet. From the drawn wall
  // a ray inward, at a swimmer's body heights, meets a box within PLAYER_R + SLACK.
  it('stops a swimmer within PLAYER_R + SLACK of the drawn walls, from his feet to his head', () => {
    const water = FRAME.water;
    for (const [list, n] of [
      [ISLETS, 12],
      [STEPS, 10],
      [SPIRES, 16],
    ] as const) {
      for (const l of list) {
        const rs = rings(l, n, walked);
        for (let y = water - SWIM_DEPTH; y <= water + 0.7; y += 0.1) {
          for (let j = 0; j < n; j++) {
            // The ring's point j at height y, between two rings (their heights fall).
            let p: number[] | undefined;
            for (let k = 1; k + 1 < rs.length && !p; k++) {
              const [a, b] = [rs[k][j], rs[k + 1][j]];
              if (a[1] >= y && b[1] <= y) {
                const f = (a[1] - y) / (a[1] - b[1] || 1);
                p = [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f];
              }
            }
            if (!p) {
              continue;
            }
            const [dx, dz] = [p[0] - l[0], p[1] - l[1]];
            const r = Math.hypot(dx, dz);
            expect(
              gapAt(l[0], l[1], y, dx / r, dz / r, r),
              `form ${l[4]} at ${y.toFixed(1)}`,
            ).toBeLessThan(PLAYER_R + SLACK);
          }
        }
      }
    }
  });
});
