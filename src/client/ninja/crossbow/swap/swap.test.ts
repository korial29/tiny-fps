import { describe, expect, it } from 'vitest';
import { CROSSBOW_COOL, CROSSBOW_MAG } from '../../../../shared/crossbow/constants';
import { dot, sub } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { batteryAt, curled, handled, swapping } from './hand';
import { HAND, STEPS } from './data';
import { kickAt, strungOf } from './string';

const AX: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];
/** The pouch on the left hip, under and behind the crossbow. */
const HIP: [Vec3, Vec3[]] = [
  [-0.35, -0.45, 0.2],
  [
    [-1, 0, 0],
    [0, 0, -1],
    [0, -1, 0],
  ],
];
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const at = (s: number) => swapping(s, [0, 0, 0], AX, HIP);
const FRAMES = Array.from({ length: 91 }, (_, k) => k / 90);

describe("the crossbow's magazine swapped", () => {
  it('has the battery in the closed hand all the way, never a jump', () => {
    const { pulled, release, taken, brought } = STEPS;
    for (const s of FRAMES) {
      const { carry, at: hand, thumb, fingers } = at(s);
      expect(!!carry, `${s}`).toBe((s >= pulled && s < release) || (s >= taken && s < brought));
      expect(Math.abs(dot(thumb, fingers))).toBeLessThan(1e-6);
      if (carry) {
        expect(far(carry[0], hand)).toBeCloseTo(HAND.hold, 6);
        expect(curled(s)).toBeGreaterThan(0.2);
      }
    }
    // Under 16 cm a frame: a quick hand, not a jump.
    for (let k = 1; k < FRAMES.length; k++) {
      const step = far(at(FRAMES[k]).at, at(FRAMES[k - 1]).at);
      expect(step, `${FRAMES[k]}`).toBeLessThan(0.16);
    }
    // Taken from the well and given back to it where the crossbow has it.
    for (const s of [pulled, brought - 1e-6]) {
      expect(
        far(at(s).carry![0], batteryAt([0, 0, 0], AX, s < brought - 1e-3 ? s : brought)[0]),
      ).toBeLessThan(1e-3);
    }
  });

  it('starts and ends with the hand on the fore stock', () => {
    expect([handled(-1), handled(0), handled(1)]).toEqual([0, 0, 0]);
    expect(handled(0.5)).toBe(1);
  });
});

describe("the crossbow's string", () => {
  const p = { tubes: 5, cool: 0, reload: 0 };

  it('snaps past its rest at a shot and is back with a bolt lit before the next', () => {
    const seen = Array.from({ length: CROSSBOW_COOL }, (_, t) =>
      strungOf({ ...p, cool: CROSSBOW_COOL - t }),
    );
    expect(Math.min(...seen.map(v => v[0]))).toBeLessThan(0);
    expect(seen[0][1]).toBe(0);
    expect(seen.at(-1)).toEqual([1, 1]);
    expect(strungOf(p)).toEqual([1, 1]);
    expect(strungOf({ ...p, tubes: 0 })).toEqual([0, 0]);
  });

  it('is hauled back at the end of a reload, let down at its start with bolts left', () => {
    const empty = { tubes: 0, cool: 0, reload: 45 };
    expect(strungOf(empty, 0.69)).toEqual([0, 0]);
    expect(strungOf(empty, 0.806)).toEqual([1, 1]);
    expect(strungOf(p, 0)).toEqual([1, 1]);
    expect(strungOf(p, 0.5)).toEqual([0, 0]);
    // A fresh magazine has loosed nothing, whatever weapon the wait is from.
    expect(strungOf({ tubes: CROSSBOW_MAG, cool: 9, reload: 0 })).toEqual([1, 1]);
  });

  it('kicks each bolt its own way, spent before the next', () => {
    expect(kickAt(CROSSBOW_COOL, 1)).toEqual([0, 0, 0]);
    const peaks = [1, 2, 3, 4].map(n => kickAt(1, n)[0]);
    expect(new Set(peaks).size).toBe(4);
    expect(Math.min(...peaks)).toBeGreaterThan(0.6);
    expect(Math.abs(kickAt(CROSSBOW_COOL - 1, 3)[0])).toBeLessThan(0.03);
  });
});
