import { describe, expect, it } from 'vitest';
import {
  CROSSBOW_COOL,
  CROSSBOW_MAG,
  CROSSBOW_RELOAD,
} from '../../../../shared/crossbow/constants';
import { ROLE } from '../../../../shared/kit';
import { STILL } from '../../../../shared/physics';
import type { PlayerState } from '../../../../shared/types';
import { createBody } from '../../../body/create';
import { JOINT as J } from '../../../rig';
import type { Quat } from '../../../rig';
import { HUMAN } from '../../../pose/report/data';
import { anatomy } from '../../../pose/report/limits';
import { replay } from '../../../pose/report/run';
import { marked } from '../marked';
import { cross, dot, sub, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { magazineIn, curled, handled, swapping } from './hand';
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
  it('has the magazine in the closed hand, its flank to the palm, all the way, never a jump', () => {
    const { pulled, release, taken, brought } = STEPS;
    for (const s of FRAMES) {
      const { carry, at: hand, thumb, fingers } = at(s);
      expect(!!carry, `${s}`).toBe((s >= pulled && s < release) || (s >= taken && s < brought));
      expect(Math.abs(dot(thumb, fingers))).toBeLessThan(1e-6);
      if (carry) {
        expect(far(carry[0], hand)).toBeCloseTo(Math.hypot(HAND.hold, HAND.low), 6);
        // Its right is the palm's: it only swings under it, and lies along the gun's as it leaves the well.
        expect(dot(carry[1][0], cross(fingers, thumb))).toBeCloseTo(1, 6);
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
        far(at(s).carry![0], magazineIn([0, 0, 0], AX, s < brought - 1e-3 ? s : brought)[0]),
      ).toBeLessThan(1e-3);
    }
  });

  it('starts and ends with the hand on the fore stock', () => {
    expect([handled(-1), handled(0), handled(1)]).toEqual([0, 0, 0]);
    expect(handled(0.5)).toBe(1);
  });
});

describe('his own left hand through it', () => {
  it('goes to the magazine and back to the fore stock without tumbling (the user, 2026-12-31)', () => {
    const body = createBody();
    const me = {
      ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ...STILL },
      ...{ role: ROLE.NINJA, ammo: 12, mag: 1, blade: true, wield: false },
      ...{ rocketed: true, flak: 60, rockets: 0, cool: 0, shots: 6 },
    } as PlayerState;
    for (let i = 0; i < 90; i++) {
      body.update(marked(me, true), 1 / 60);
    }
    let was: Quat | undefined;
    let along: Vec3 | undefined;
    const elbow: number[] = [];
    const steps: number[] = [];
    for (let t = CROSSBOW_RELOAD; t >= 0; t--) {
      body.update(marked({ ...me, reload: t, rockets: t ? 0 : CROSSBOW_MAG }, true), 1 / 60);
      const { pos, rot } = body.pose([0, 1.6, 0], 0, 0)!;
      const q = rot[J.HAND_L];
      const fore = unit(sub(pos[J.HAND_L], pos[J.FOREARM_L]));
      elbow.push(along ? (Math.acos(Math.min(dot(fore, along), 1)) * 180) / Math.PI : 0);
      along = fore;
      const cos = was ? Math.abs(q.reduce((n, v, i) => n + v * was![i], 0)) : 1;
      steps.push((2 * Math.acos(Math.min(cos, 1)) * 180) / Math.PI);
      was = q;
    }
    const swing = Math.max(...steps);
    expect(swing, `${steps.map(v => v.toFixed(0)).join(' ')}`).toBeLessThan(26);
    // The elbow went from one side to the other in a frame, the forearm 60 degrees round.
    expect(Math.max(...elbow), `${elbow.map(v => v.toFixed(0)).join(' ')}`).toBeLessThan(28);
  });
});

describe('his body through it, seen by others', () => {
  // The hold at rest has the trunk 33 degrees over its limit and the forearm 10: not this move's.
  const MOST: Record<string, number> = {
    'trunk twist': 34,
    'forearm.L pronate': 14,
  };
  it.each(['boltswap', 'boltburst'])('%s keeps every joint near a man’s range', move => {
    const over: string[] = [];
    replay({ role: 'ninja', move }, ({ i, s }) => {
      for (const v of anatomy(s, HUMAN)) {
        if (v.over > (MOST[`${v.joint} ${v.dof}`] ?? 0)) {
          over.push(`${i} ${v.joint} ${v.dof} ${v.over.toFixed(0)}`);
        }
      }
    });
    expect(over).toEqual([]);
  });
});

describe("the crossbow's string", () => {
  const p = { rockets: 5, cool: 0, reload: 0 };

  it('snaps past its rest at a shot and is back with a bolt lit before the next', () => {
    const seen = Array.from({ length: CROSSBOW_COOL }, (_, t) =>
      strungOf({ ...p, cool: CROSSBOW_COOL - t }),
    );
    expect(Math.min(...seen.map(v => v[0]))).toBeLessThan(0);
    expect(seen[0][1]).toBe(0);
    expect(seen.at(-1)).toEqual([1, 1]);
    expect(strungOf(p)).toEqual([1, 1]);
    expect(strungOf({ ...p, rockets: 0 })).toEqual([0, 0]);
  });

  it('is hauled back at the end of a reload, let down at its start with bolts left', () => {
    const empty = { rockets: 0, cool: 0, reload: 45 };
    expect(strungOf(empty, 0.69)).toEqual([0, 0]);
    expect(strungOf(empty, 0.806)).toEqual([1, 1]);
    expect(strungOf(p, 0)).toEqual([1, 1]);
    expect(strungOf(p, 0.5)).toEqual([0, 0]);
    // A fresh magazine has loosed nothing, whatever weapon the wait is from.
    expect(strungOf({ rockets: CROSSBOW_MAG, cool: 9, reload: 0 })).toEqual([1, 1]);
  });

  it('kicks each bolt its own way, spent before the next', () => {
    expect(kickAt(CROSSBOW_COOL, 1)).toEqual([0, 0, 0]);
    const peaks = [1, 2, 3, 4].map(n => kickAt(1, n)[0]);
    expect(new Set(peaks).size).toBe(4);
    expect(Math.min(...peaks)).toBeGreaterThan(0.6);
    expect(Math.abs(kickAt(CROSSBOW_COOL - 1, 3)[0])).toBeLessThan(0.03);
  });
});
