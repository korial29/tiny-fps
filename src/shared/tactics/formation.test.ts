import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { FORMATION_GAP, SPREAD_GAP } from './data';
import { FORMATIONS, formationSlots, nextFormation } from './formation';

const world = new Room({ map: 'highline' }).world;
/** The open middle of red's spawn roof (12 to 52 by 212 to 240, its top at 26). */
const ROOF: [number, number, number] = [26, 26, 228];
const flat = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

describe('formations', () => {
  it('cycles through every formation and back to the wedge', () => {
    expect(FORMATIONS[0]).toBe('wedge');
    expect(nextFormation('block')).toBe('wedge');
    expect(nextFormation('wedge')).toBe('line');
  });

  it('lays a wedge behind its point, its arms either side, facing the order', () => {
    // Facing -z (yaw 0): behind is +z, the right +x.
    const s = formationSlots(world, ROOF, 0, 'wedge', 4);
    expect(s[0]).toEqual(ROOF);
    expect(s[1][2]).toBeCloseTo(ROOF[2] + FORMATION_GAP, 1);
    expect(s[1][0]).toBeLessThan(ROOF[0]);
    expect(s[2][0]).toBeGreaterThan(ROOF[0]);
    expect(s[3][2]).toBeGreaterThan(s[1][2]);
  });

  it('lays a line across the facing and a column along it', () => {
    const line = formationSlots(world, ROOF, 0, 'line', 4);
    expect(new Set(line.map(v => v[2].toFixed(1))).size).toBe(1);
    expect(line[3][0] - line[0][0]).toBeCloseTo(3 * FORMATION_GAP, 1);
    // Facing -x (yaw a quarter turn): the column trails off to +x.
    const col = formationSlots(world, ROOF, Math.PI / 2, 'column', 4);
    col.slice(1).forEach((v, k) => {
      expect(v[0]).toBeCloseTo(ROOF[0] + (k + 1) * FORMATION_GAP, 1);
      expect(v[2]).toBeCloseTo(ROOF[2], 1);
    });
  });

  it('keeps a spread 5 m or more apart', () => {
    const s = formationSlots(world, ROOF, 0.4, 'spread', 4);
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        expect(flat(s[i], s[j])).toBeGreaterThanOrEqual(Math.min(5, SPREAD_GAP) - 0.01);
      }
    }
  });

  it('lays a circle round the spot and a block two abreast', () => {
    const ring = formationSlots(world, ROOF, 0.4, 'circle', 4);
    for (const v of ring) {
      expect(flat(v, ROOF)).toBeCloseTo(FORMATION_GAP, 1);
    }
    expect(flat(ring[0], ring[2])).toBeCloseTo(2 * FORMATION_GAP, 1);
    const block = formationSlots(world, ROOF, 0, 'block', 4);
    expect(flat(block[0], block[1])).toBeCloseTo(FORMATION_GAP, 1);
    expect(flat(block[0], block[2])).toBeCloseTo(FORMATION_GAP, 1);
  });

  it('never puts a place off the roof: one past the edge comes back onto its floor', () => {
    // At the roof's back edge (z 240), facing -z: a column trails off it, past the edge.
    const edge: [number, number, number] = [26, 26, 238.5];
    for (const f of FORMATIONS) {
      for (const v of formationSlots(world, edge, 0, f, 4)) {
        expect(Math.abs(v[1] - 26), f).toBeLessThan(0.6);
        expect(v[2], f).toBeLessThanOrEqual(240);
      }
    }
  });
});
