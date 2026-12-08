// The joint angles of a pose (angles.ts) held against a table of ranges (data.ts): what is out.
import { measure } from './angles';
import type { Reading, Solved } from './angles';
import { MARGIN } from './data';
import type { Limits } from './data';

/** Something out of range in a pose: a joint angle (degrees) or a contact (metres). */
export interface Violation {
  /** The joint or the contact ('knee.L', 'grip.L'), and what of it ('flex', 'gap'). */
  joint: string;
  dof: string;
  value: number;
  lo: number;
  hi: number;
  /** How far past the nearer bound, positive. */
  over: number;
  unit: 'deg' | 'm';
}

/** The violation of `value` against [lo, hi], if it is out. */
export const outOf = (
  joint: string,
  dof: string,
  value: number,
  [lo, hi]: readonly [number, number],
  unit: Violation['unit'],
): Violation | undefined =>
  value < lo || value > hi
    ? { joint, dof, value, lo, hi, over: value < lo ? lo - value : value - hi, unit }
    : undefined;

/**
 * The readings out of their joint's range in `table` (the joint's name without its side) by more
 * than MARGIN. The violation keeps the range itself as its bounds and its excess over it.
 */
export const judge = (readings: Reading[], table: Limits): Violation[] => {
  const out: Violation[] = [];
  for (const r of readings) {
    const range = table[r.joint.split('.')[0]]?.[r.dof];
    const v = range && outOf(r.joint, r.dof, r.deg, range, 'deg');
    if (v && v.over > MARGIN) {
      out.push(v);
    }
  }
  return out;
};

/** The joint angles of a solved pose out of the ranges of `table`; `twist`: the planes too (measure()). */
export const anatomy = (s: Solved, table: Limits, twist = false): Violation[] =>
  judge(measure(s, twist), table);
