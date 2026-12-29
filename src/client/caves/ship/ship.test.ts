import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { STRIDE } from '../../mesh';
import { whole } from '../../shape/slices';
import { RAMP, buildShip, loadShip, placeMoving, placeShip } from './index';
import type { EvacShip } from './index';

const BERTH = { at: [0, 0, 0] as [number, number, number], yaw: 0 };
await Promise.all([ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA].map(r => loadShip(r)));
const SHIPS = (
  [
    ['Terran', ROLE.MARINE],
    ['Krigare', ROLE.HUNTER],
    ['Hyoko', ROLE.NINJA],
  ] as const
).map(([name, role]) => ({ name, role, ship: whole(buildShip(role)) }));

/** The least and the most of x, y and z over `v`. */
const boxOf = (v: number[]) => {
  const [lo, hi] = [Array<number>(3).fill(Infinity), Array<number>(3).fill(-Infinity)];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[i + k]);
      hi[k] = Math.max(hi[k], v[i + k]);
    }
  }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
};
const standing = (ship: EvacShip) => {
  const out: number[] = [];
  placeShip(out, ship, BERTH);
  placeMoving(out, { ...ship, ramp: [], rotor: [], lights: [] }, BERTH, { ramp: 1, turns: 0 });
  return out;
};
const rampAt = (ship: EvacShip, ramp: number) => {
  const out: number[] = [];
  placeMoving(out, { ...ship, legs: undefined, rotors: [], lights: [] }, BERTH, { ramp, turns: 0 });
  return boxOf(out);
};

describe('the evacuation ships', () => {
  const one = boxOf(standing(SHIPS[0].ship));

  it.each(SHIPS)('$name: the same footprint and height, within a tenth', ({ name, ship }) => {
    const { lo, hi, size } = boxOf(standing(ship));
    const n = [ship.still, ...ship.pods, ship.ramp, ship.lights].reduce((s, v) => s + v.length, 0);
    const legs = (ship.legs?.pieces ?? []).reduce((s, v) => s + 4 * v.length, 0);
    const all = (n + legs + ship.rotor.length * ship.rotors.length) / STRIDE;
    process.stderr.write(
      `${name}: ${all} vertices, ${size.map(v => v.toFixed(2))} from ${lo.map(v => v.toFixed(2))} to ${hi.map(v => v.toFixed(2))}\n`,
    );
    expect(all).toBeLessThanOrEqual(60_000);
    size.forEach((v, k) => expect(Math.abs(v / one.size[k] - 1)).toBeLessThanOrEqual(0.1));
    expect(Math.abs(lo[1])).toBeLessThan(0.02);
    // It stands over the same spot.
    expect(Math.abs(lo[2] + hi[2] - one.lo[2] - one.hi[2]) / 2).toBeLessThan(0.6);
  });

  it.each(SHIPS)('$name: one ramp, its lip on the ground, shut against the stern', ({ ship }) => {
    const open = rampAt(ship, 1);
    expect(open.size[0]).toBeCloseTo(RAMP.w, 1);
    expect(open.hi[2]).toBeCloseTo(RAMP.z + RAMP.l * Math.cos(RAMP.slope), 1);
    expect(open.lo[1]).toBeGreaterThan(-0.25);
    const shut = rampAt(ship, 0);
    expect(shut.hi[1]).toBeCloseTo(RAMP.y + RAMP.l, 1);
    expect(shut.hi[2]).toBeLessThan(RAMP.z + 0.25);
  });

  it.each(SHIPS)('$name: nothing stands in the way in, up the ramp to the bay', ({ ship }) => {
    const { still } = ship;
    const inWay: number[][] = [];
    for (let i = 0; i < still.length; i += STRIDE) {
      const [x, y, z] = still.slice(i, i + 3);
      // Over the ramp, and in the bay's aisle.
      const floor = RAMP.y - Math.max(0, z - RAMP.z) * Math.tan(RAMP.slope);
      if (Math.abs(x) < 0.6 && z > 1 && z < 6.9 && y > floor + 0.12 && y < floor + 1.8) {
        inWay.push([x, y, z]);
      }
    }
    expect(inWay).toEqual([]);
  });

  it.each(SHIPS)('$name: finite vertices with unit normals', ({ ship }) => {
    const { still, pods, ramp, rotor, lights, legs } = ship;
    for (const v of [still, ...pods, ramp, rotor, lights, ...(legs?.pieces ?? [])]) {
      expect(v.length % (3 * STRIDE)).toBe(0);
      expect(v.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < v.length; i += STRIDE) {
        expect(Math.hypot(v[i + 3], v[i + 4], v[i + 5])).toBeCloseTo(1, 2);
      }
    }
  });
});
