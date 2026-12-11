import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, WEST } from '../../../test/pilot';
import { EDGE, FRAME, HULL, LAYOUT, ROCKS, TRUNKS, ZED, blockOf, walked } from '../beach';
import { FOREST_SOLID } from './forest';
import { rockMid } from '../moon';
import { ground } from '../relief';
import { KEY, MODE } from '../types';
import { world, brushes, MID, same, red, inArea } from '../../../test/beach';

describe('LANDFALL, the edges', () => {
  it('makes each first palm and each headland rock solid where it is listed, as ghosts: the scenery draws them', () => {
    expect(TRUNKS.length).toBeGreaterThan(15);
    for (const [x, z, r] of TRUNKS) {
      expect(x).toBeGreaterThanOrEqual(FRAME.trees);
      expect(x).toBeLessThan(EDGE.east - 1);
      expect(z).toBeGreaterThan(MID + HULL.r + 1);
      for (const side of [z, ZED - z]) {
        const mine = brushes.filter(
          b =>
            b.ghost &&
            Math.abs((b.min[0] + b.max[0]) / 2 - x) < 1e-9 &&
            Math.abs((b.min[2] + b.max[2]) / 2 - side) < 1e-9,
        );
        expect(mine).toHaveLength(1);
        expect(mine[0].max[0] - mine[0].min[0]).toBeCloseTo(2 * r, 9);
        expect(mine[0].min[1]).toBeLessThan(ground(world, x, side));
        expect(mine[0].max[1]).toBeGreaterThan(ground(world, x, side) + 6);
      }
    }
    // The rocks: every box inside what blockOf() draws (its corners within 0.5 m of it), and a ghost.
    for (const [n, c] of LAYOUT.crags.entries()) {
      const far = n >= ROCKS.length;
      expect([c.at[0], far ? ZED - c.at[2] : c.at[2], c.R, c.H, c.s]).toEqual(
        ROCKS[n % ROCKS.length],
      );
      // (The height of red's: the lattice's triangles are not mirrored, the rocks are.)
      expect(c.at[1]).toBe(walked(c.at[0], far ? ZED - c.at[2] : c.at[2]));
      // (The mass's great rocks stand mostly behind the headland's wall, where they need none.)
      expect(c.parts.length).toBeGreaterThan(4);
      expect(c.parts.length).toBeLessThan(130); // (2026-12-11, the rocks' hitbox: 28 to 115 boxes a red rock, were under 50)
      const { reach } = blockOf(c.s, c.R, c.H);
      const mid = c.at[1] + rockMid(c.H);
      for (const [x0, y0, z0, x1, y1, z1] of c.parts) {
        expect(
          brushes.some(b => b.ghost && same(b, { ...b, min: [x0, y0, z0], max: [x1, y1, z1] })),
        ).toBe(true);
        for (const x of [x0, x1]) {
          for (const y of [Math.max(y0, c.at[1] - 0.5), y1]) {
            for (const z of [z0, z1]) {
              const d = [x - c.at[0], y - mid, (far ? -1 : 1) * (z - c.at[2])];
              const l = Math.hypot(...d);
              expect(l - reach([d[0] / l, d[1] / l, d[2] / l])).toBeLessThan(0.5);
            }
          }
        }
      }
    }
  });

  it('is closed by walls nobody sees, 40 m high: the forest behind the first palms and each headland', () => {
    const walls = brushes.filter(b => b.ghost && b.max[1] === 40 && !FOREST_SOLID.includes(b));
    expect(walls).toHaveLength(2);
    // The forest's solid starts at the first palms and leaves only its paths and glade open.
    expect(FOREST_SOLID.every(b => brushes.includes(b) && b.min[0] >= EDGE.east)).toBe(true);
    expect(Math.min(...FOREST_SOLID.map(b => b.min[0]))).toBe(EDGE.east);
    expect(walls.filter(b => b.min[2] === ZED - EDGE.cape && b.min[0] < -40)).toHaveLength(1);
    expect(EDGE.east).toBeGreaterThan(Math.max(...TRUNKS.map(t => t[0] + t[2])) + 1);
    expect(EDGE.east).toBeLessThan(FRAME.east);
  });

  it('lets no runner out: sprinting and jumping at the trees, the headlands and the sea from all along them', () => {
    const runs: [number, number, number][] = [];
    for (let z = 12; z <= ZED - 12; z += 16) {
      // Not into the tail, which lies in the water on the line.
      runs.push([88, z, EAST], [20, Math.abs(z - MID) < HULL.r + 2 ? z - 12 : z, WEST]);
    }
    for (let x = 18; x <= 92; x += 6) {
      runs.push([x, ZED - 20, SOUTH], [x, 20, NORTH]);
    }
    for (const [x, z, yaw] of runs) {
      const s = red().put(x, ground(world, x, z), z, yaw);
      for (let k = 0; k < 420; k++) {
        const p = s.step(KEY.FORWARD | KEY.SPRINT | (k % 30 < 2 ? KEY.JUMP : 0), yaw);
        expect(inArea(p), `from ${x}, ${z}, step ${k}: ${p.x}, ${p.y}, ${p.z}`).toBe(true);
      }
      // Stopped by a trunk, the wall or a rock, or out at sea, swimming: not far from where he was heading.
      expect(yaw === WEST ? s.modes.has(MODE.SWIM) : true, `from ${x}, ${z}`).toBe(true);
    }
    // Off the nose's back, the highest place there is, and off the lagoon's engine toward the open sea.
    const top = HULL.axis[2] + HULL.r;
    for (const [x, y, z, yaw] of [
      [84, top, MID, EAST],
      [84, top, MID + 1, (EAST + SOUTH) / 2],
      [6, 1.4, 137, WEST],
    ]) {
      const s = red().put(x, y, z, yaw);
      for (let k = 0; k < 300; k++) {
        const keys = KEY.FORWARD | KEY.SPRINT | (k % 40 < 2 ? KEY.JUMP : 0);
        expect(inArea(s.step(keys, yaw))).toBe(true);
      }
    }
  });
});
