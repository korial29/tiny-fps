import { describe, expect, it } from 'vitest';
import { EAST, Sim } from '../../../test/pilot';
import { PEBBLES, strewn } from '../../client/moonscape';
import { RUN_SPEED, STEP_H, TICK_HZ } from '../constants/core';
import { FLATS, LAYOUT, PYLONS, MOON, STRIPS, ZED } from '../moon';
import { ground } from '../relief';
import { KEY, TEX } from '../types';
import type { Brush } from '../world';
import { world, teams, brushes } from '../../../test/moon';

describe('MOON, a few rocks, pebbles', () => {
  const all = strewn(MOON);
  const half = all.slice(0, all.length / 2);
  /** The rille and its lips: where the stepping stones are. */
  const kept = (b: Brush) =>
    (b.min[2] >= ZED / 2 - 16.5 && b.max[2] <= ZED / 2 + 16.5) ||
    PYLONS.some(([x, , h]) => b.min[0] === x - h && b.max[0] === x + h);

  it("leaves sixteen boulders standing on the floor and no other rock: every ghost of stone off the ground is a box of one of them, a mast's foot, a stepping stone or a lip's", () => {
    // A ghost of stone that stands over the ground at its middle, out of the rille.
    const rocks = brushes.filter(b => {
      const [x, z] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
      const g = ground(world, x, z);
      return (
        b.ghost &&
        b.top === TEX.STONE &&
        !kept(b) &&
        b.max[1] > (Number.isFinite(g) ? Math.max(g, 0) : 0) + 0.3 &&
        b.max[0] - b.min[0] < 12 &&
        b.max[2] - b.min[2] < 12
      );
    });
    // The boulders, both sides: red's eight and their mirrors.
    const crags = LAYOUT.crags.flatMap(c => [
      [c.at[0], c.at[2], c.R],
      [c.at[0], ZED - c.at[2], c.R],
    ]);
    expect(crags).toHaveLength(16);
    const loose = rocks.filter(
      b =>
        !crags.some(
          ([x, z, r]) =>
            Math.hypot((b.min[0] + b.max[0]) / 2 - x, (b.min[2] + b.max[2]) / 2 - z) < 1.4 * r,
        ),
    );
    // The rest are masts' feet: six dishes 0.8 m wide, the lamps of the jump ramps 0.4 m wide.
    expect(loose.length).toBeLessThanOrEqual(22);
    expect(
      Math.max(...loose.map(b => Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]))),
    ).toBeLessThan(0.81);
    // (All of their boxes but the few that end under the ground.)
    const boxes = 2 * LAYOUT.crags.reduce((t, c) => t + c.parts.length, 0);
    expect(boxes).toBe(730);
    expect(rocks.length - loose.length).toBeGreaterThan(0.98 * boxes);
    expect(rocks.length - loose.length).toBeLessThanOrEqual(boxes);
    // Kept: the three east stepping stones.
    expect(LAYOUT.pillars).toHaveLength(3);
    for (const [x0, z0, x1, z1, y] of LAYOUT.pillars) {
      expect(
        brushes.some(
          b =>
            b.min[0] === x0 &&
            b.min[2] === z0 &&
            b.max[0] === x1 &&
            b.max[2] === z1 &&
            b.max[1] === y,
        ),
      ).toBe(true);
    }
    // No box where a boulder stood and none stands now.
    expect(LAYOUT.sites.length).toBeGreaterThan(40);
    for (const [x, z, r] of LAYOUT.sites.filter(
      q => !crags.some(c => Math.hypot(q[0] - c[0], q[1] - c[1]) < 1.4 * c[2] + q[2] + 1),
    )) {
      for (const w of [z, ZED - z]) {
        expect(
          brushes.some(
            b =>
              b.ghost &&
              b.max[1] > Math.max(ground(world, x, w), 0) + 0.3 &&
              b.max[0] - b.min[0] < 12 &&
              b.min[0] < x + r &&
              b.max[0] > x - r &&
              b.min[2] < w + r &&
              b.max[2] > w - r &&
              !kept(b),
          ),
          `where a boulder stood, ${x}, ${w}`,
        ).toBe(false);
      }
    }
  });

  it('strews pebbles of three sizes, each on the ground, under a step high, mirrored, thickest where the boulders stood', () => {
    expect(PEBBLES).toEqual([0.08, 0.2, 0.45]);
    expect(half.length).toBeGreaterThan(1200);
    const count = [0, 1, 2].map(k => half.filter(p => p[3] === k).length);
    expect(count.every(n => n > 50)).toBe(true);
    expect(count[0]).toBeGreaterThan(count[1]);
    expect(count[1]).toBeGreaterThan(count[2]);
    expect(half.every(p => [0, 1, 2].includes(p[3]))).toBe(true);
    // The largest, at its widest and tallest, is under a step.
    expect(PEBBLES[2] * 1.12).toBeLessThan(STEP_H + 0.01);
    for (const [x, y, z] of all) {
      // On the ground as it is walked on, to the centimetre.
      expect(Math.abs(y - ground(world, x, z)), `pebble at ${x}, ${z}`).toBeLessThan(0.01);
    }
    // Red's half, then blue's: each the mirror of one of red's, of its size.
    expect(half.every(p => p[2] > ZED / 2)).toBe(true);
    half.forEach((p, k) => {
      const q = all[half.length + k];
      expect([q[0], q[2], q[3]]).toEqual([p[0], ZED - p[2], p[3]]);
    });
    // Thickest where a boulder stood: within twice its radius of a site, forty times the density of the rest of the floor.
    const near = half.filter(p =>
      LAYOUT.sites.some(([x, z, r]) => Math.hypot(p[0] - x, p[2] - z) < 2 * r),
    ).length;
    const area = LAYOUT.sites.reduce((t, c) => t + Math.PI * 4 * c[2] * c[2], 0);
    expect(near / area).toBeGreaterThan((40 * (half.length - near)) / (Math.PI * 300 * 360 * 0.5));
    // None in a boulder, a ring of ten and more at the foot of each.
    for (const c of LAYOUT.crags) {
      const d = half.map(p => Math.hypot(p[0] - c.at[0], p[2] - c.at[2]) / c.R);
      expect(Math.min(...d)).toBeGreaterThan(1.3);
      expect(d.filter(v => v < 2.1).length, `boulder at ${c.at}`).toBeGreaterThanOrEqual(10);
    }
    // Clusters, no even sprinkle: half of them have another within a metre and a half.
    const close = half.filter(p =>
      half.some(q => q !== p && Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.5),
    ).length;
    expect(close / half.length).toBeGreaterThan(0.5);
  });

  it('keeps the pebbles off what the game needs clear: 2.5 m from a base, a pad, a rover, a pack or a spawn, off the strips of the jumps, out of the rille', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
      ...MOON.rovers!,
    ];
    for (const [x, , z] of all) {
      const zc = Math.abs(z - ZED / 2);
      for (const [x0, z0, x1, z1] of FLATS) {
        expect(
          Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0)),
        ).toBeGreaterThan(2.49);
      }
      for (const [x0, z0, x1, z1] of STRIPS) {
        expect(x < x0 || x > x1 || zc < z0 || zc > z1).toBe(true);
      }
      expect(Number.isFinite(ground(world, x, z))).toBe(true);
    }
    for (const [x, , z] of points) {
      expect(
        all.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.4),
        `pebble by ${x}, ${z}`,
      ).toBe(false);
    }
    // No ship lands on one, no rover parks on one: the pads and the rovers' places are among FLATS.
    for (const [x, z] of LAYOUT.pads) {
      expect(all.some(p => Math.hypot(p[0] - x, p[2] - z) < 15)).toBe(false);
    }
  });

  it('collides with no pebble: a runner walks straight through the thickest clusters on the ground, never lifted, never slowed', () => {
    // No brush where one lies.
    for (const [x, y, z] of all) {
      expect(
        brushes.some(
          b =>
            b.min[0] < x &&
            b.max[0] > x &&
            b.min[2] < z &&
            b.max[2] > z &&
            b.max[1] > y + 0.02 &&
            b.min[1] < y + 0.5,
        ),
        `pebble at ${x}, ${z}`,
      ).toBe(false);
    }
    // Across the two places where a field stone stood and none stands now, west to east, and four clusters along the walls.
    for (const [x, z, r] of [LAYOUT.sites[0], LAYOUT.sites[5], ...LAYOUT.sites.slice(8, 12)]) {
      const s = Sim.at(world).put(x - 2 * r - 2, ground(world, x - 2 * r - 2, z), z, EAST);
      const steps = Math.ceil(((4 * r + 4) / RUN_SPEED) * TICK_HZ) + 15;
      for (let n = 0; n < steps; n++) {
        s.step(KEY.FORWARD, EAST);
        expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z)), `at ${s.p.x}, ${z}`).toBeLessThan(
          0.06,
        );
      }
      expect(s.p.x).toBeGreaterThan(x + 2 * r + 1.5);
      expect(Math.abs(s.p.z - z)).toBeLessThan(0.05);
      expect(s.modes.size).toBe(1);
    }
  });
});
