import { describe, expect, it } from 'vitest';
import { STRIDE } from '../../../src/client/mesh';
import { FLIGHT } from '../../../src/shared/tactics/dropship/data';
import { poseAt } from '../../../src/shared/tactics/dropship/flight';
import * as hyoko from '../../../src/client/dropship/hyoko/model';
import * as krigare from '../../../src/client/dropship/krigare/model';
import type { Ship } from '../../../src/client/dropship/fleet';
import * as terran from '../../../src/client/dropship/model';

const FLEETS = [
  { name: 'Terran', ...terran },
  { name: 'Krigare', ...krigare },
  { name: 'Hyoko', ...hyoko },
];
const tris = (shipOf: (lod: number, team: number) => Ship, lod: number) => {
  const s = shipOf(lod, 0);
  const legs = s.legs.pieces.reduce((n, v) => n + 4 * v.length, 0);
  const v = s.body.length + s.ramp.length + legs + 4 * s.blades.length + s.lights.length;
  return v / STRIDE / 3;
};

describe('the dropship', () => {
  it.each(FLEETS)(
    '$name: builds ahead each ship the match can show, both levels and both teams, into shipOf()’s cache',
    ({ shipOf, shipWarmups }) => {
      const built = shipWarmups().map(w => w());
      const shown = [0, 2].flatMap(lod => [0, 1].map(team => shipOf(lod, team)));
      expect(built).toHaveLength(4);
      built.forEach((ship, k) => expect(ship).toBe(shown[k]));
    },
  );

  it.each(FLEETS)(
    '$name: stays near 3,000 triangles (9,000 vertices) near and 400 far',
    ({ name, shipOf }) => {
      const [near, far] = [tris(shipOf, 2), tris(shipOf, 0)];
      process.stderr.write(`${name}: near ${near} tris, far ${far} tris\n`);
      expect(near * 3).toBeLessThanOrEqual(9000);
      expect(far).toBeLessThanOrEqual(450);
    },
  );

  it.each(FLEETS)('$name: builds finite vertices, the team only in its paint', ({ shipOf }) => {
    for (const lod of [0, 2]) {
      const [a, b] = [shipOf(lod, 0), shipOf(lod, 1)];
      expect(a.body.every(Number.isFinite)).toBe(true);
      expect(a.body.length).toBe(b.body.length);
      expect(a.body).not.toEqual(b.body);
    }
  });

  it('sits on its legs with the ramp down at the landing, and flies in and out', () => {
    const at = poseAt(0)!;
    expect(at.up).toBeCloseTo(0, 1);
    expect(at.ramp).toBe(1);
    expect(poseAt(FLIGHT.IN - 0.1)).toBeUndefined();
    expect(poseAt(FLIGHT.GONE + 0.1)).toBeUndefined();
    expect(poseAt(FLIGHT.LIFT - 0.05)!.ramp).toBeLessThan(0.05);
    expect(poseAt(FLIGHT.IN + 0.01)!.up).toBeGreaterThan(FLIGHT.HIGH * 0.9);
  });

  it('moves without a jump from one phase to the next', () => {
    let last = poseAt(FLIGHT.IN)!;
    for (let t = FLIGHT.IN + 0.01; t < FLIGHT.GONE; t += 0.01) {
      const p = poseAt(t)!;
      expect(Math.abs(p.up - last.up), `up at ${t.toFixed(2)}`).toBeLessThan(0.6);
      expect(Math.abs(p.pitch - last.pitch), `pitch at ${t.toFixed(2)}`).toBeLessThan(0.02);
      expect(Math.abs(p.ramp - last.ramp), `ramp at ${t.toFixed(2)}`).toBeLessThan(0.03);
      last = p;
    }
  });
});
