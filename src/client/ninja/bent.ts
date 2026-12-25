// The shoulder pieces' corners bent toward the arm on the CPU (armor/bell/bend.ts), each distinct one
// once a frame though most are the corner of several triangles (pads.ts place()).
import { bendTo } from '../armor/bell/bend';
import type { Bend } from '../armor/bell/bend';

/** The numbers of a corner of a piece: its place, its normal, its shade. */
const CORNER = 7;

/** Per piece, the first number of each distinct place and normal in it, and per corner which of them it is, times six. */
interface Distinct {
  first: Int32Array;
  at: Int32Array;
}
const pieces = new WeakMap<number[], Distinct>();
const distinct = (m: number[]): Distinct => {
  let d = pieces.get(m);
  if (!d) {
    const seen = new Map<string, number>();
    const first: number[] = [];
    const at = new Int32Array(m.length / CORNER);
    for (let i = 0; i < at.length; i++) {
      const key = m.slice(i * CORNER, i * CORNER + 6).join();
      let k = seen.get(key);
      if (k === undefined) {
        seen.set(key, (k = first.length));
        first.push(i * CORNER);
      }
      at[i] = k * 6;
    }
    pieces.set(m, (d = { first: Int32Array.from(first), at }));
  }
  return d;
};

/** The bent places and normals of the last piece, six numbers each, from frame to frame. */
let B = new Float64Array(0);

/**
 * The right shoulder's piece `m` on the shoulder `side`, bent by `e`: the places and normals (six
 * numbers each, good until the next call) and where each corner's are in them.
 */
export const bent = (m: number[], side: number, e: Bend): [Float64Array, Int32Array] => {
  const { first, at } = distinct(m);
  if (B.length < first.length * 6) {
    B = new Float64Array(first.length * 6);
  }
  for (let k = 0; k < first.length; k++) {
    const j = first[k];
    bendTo(B, k * 6, m[j] * side, m[j + 1], m[j + 2], m[j + 3] * side, m[j + 4], m[j + 5], e);
  }
  return [B, at];
};
