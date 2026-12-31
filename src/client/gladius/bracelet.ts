// The bracelet the shield comes out of: a band of dark metal round the left forearm, just over the wrist, and on its outside a
// dial with a ring of blue light. In the left forearm's own space from the wrist: y up the arm, -x out of the back of the
// hand (as katana/wrist.ts on the right one). No DOM.
import { SHINE, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import { once } from '../shape/cache';
import type { Lod } from '../shape/cache';
import { layer } from '../shape/emit';
import { box } from '../shape/solid';
import { section, skin } from '../shape/sweep';
import type { Out } from '../verts';
import { BRACELET as B, EMITTER as E, LENS, LIGHT, METAL, PLATE, WORN } from './data';
import { bevelled, turned } from './parts';
import type { Row } from './parts';

const SIDES = [10, 20, 32];
const MIDDLE = (B.y[0] + B.y[1]) / 2;

/** What it closes round: the suit's forearm plate, or a sleeve. */
export type Over = 'plate' | 'sleeve';

/** The middle of the emitter's face, where the shield is centred, in the forearm's space. */
export const lensAt = (over: Over): Vec3 => [-(B[over][0] + B.thick + E.high), MIDDLE, 0];

/** The emitter's own axes in the forearm's space, for a model whose -z faces out of the arm: right, up, forward. */
export const OUTWARD: Vec3[] = [
  [0, 0, -1],
  [0, 1, 0],
  [-1, 0, 0],
];

export const bracelet = (lod: Lod, over: Over): number[] =>
  once(`gladius bracelet ${lod} ${over}`, () => {
    const out: number[] = [];
    const n = SIDES[lod];
    const [a, b] = B[over];
    const [y0, y1] = B.y;
    const { thick: t, bevel: v } = B;
    // From the inside of its lower rim, over its outside, to the inside of its upper one.
    const run: [number, number, readonly number[]][] = [
      [y0, 0, PLATE],
      [y0, t - v, WORN],
      [y0 + v, t, METAL],
      [y1 - v, t, WORN],
      [y1, t - v, PLATE],
      [y1, 0, PLATE],
    ];
    const ring = ([y, up]: (typeof run)[number]) =>
      section([0, y, 0], [1, 0, 0], [0, 0, 1], a + up, b + up, n, B.square);
    for (let i = 1; i < run.length; i++) {
      const [r, g, bl] = run[i - 1][2];
      skin(out, [ring(run[i - 1]), ring(run[i])], () => [r, g, SHINE, bl]);
    }
    if (lod) {
      // A clamp before and behind, let into the band, three lit marks on it.
      const { half, wide, out: up, bevel, square } = B.clamp;
      const w = a * wide;
      for (const side of [-1, 1]) {
        const clamp: number[] = [];
        const rows: Row[] = [
          [-0.004, w, half],
          [up - bevel, w, half],
          [up, w - bevel, half - bevel],
          [up, 0, 0],
        ];
        bevelled(clamp, rows, n, i => (i === 1 ? WORN : PLATE), SHINE, square);
        const { half: size, apart } = B.mark;
        for (const k of [-1, 0, 1]) {
          const from = clamp.length;
          const [x, y] = size;
          box(clamp, [-x, k * apart - y, -up - 0.0008], [x, k * apart + y, -up], LIGHT.ring);
          layer(clamp, from, -2);
        }
        place(
          out,
          clamp,
          [0, MIDDLE, side * (b + t)],
          [
            [-side, 0, 0],
            [0, 1, 0],
            [0, 0, side],
          ],
          [0, 0, 0],
          1,
        );
      }
    }
    const dial: number[] = [];
    const rows = (p: readonly (readonly number[])[]): Row[] => p.map(([r, f]) => [f, r, r]);
    bevelled(dial, rows(E.body), n, i => (i === 1 ? WORN : PLATE), SHINE);
    turned(dial, rows(E.ring), n, LIGHT.ring, -2);
    bevelled(dial, rows(E.cap), n, i => (i ? METAL : PLATE), SHINE);
    turned(dial, rows(E.lens), n, LENS, SHINE);
    if (lod) {
      const { wide, from, to, out: high } = E.claw;
      for (const [x, y] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const claw: number[] = [];
        box(claw, [-wide, from, -high], [wide, to, 0], PLATE as number[]);
        layer(claw, 0, SHINE);
        const h = Math.SQRT1_2;
        // Its length along the diagonal.
        place(
          dial,
          claw,
          [0, 0, 0],
          [
            [y * h, -x * h, 0],
            [x * h, y * h, 0],
            [0, 0, -1],
          ],
          [0, 0, 0],
          1,
        );
      }
    }
    place(out, dial, [-(a + t), MIDDLE, 0], OUTWARD, [0, 0, 0], 1);
    return out;
  });

/** The forearm's axes in the world, for a model in its space: place() takes -z as forward. */
export const armAxes = (q: Quat): Vec3[] => [
  turn(q, [1, 0, 0]),
  turn(q, [0, 1, 0]),
  turn(q, [0, 0, -1]),
];

/** Appends the bracelet on the left wrist at `pos`, turned as the forearm `q`. */
export const wornBracelet = (out: Out, pos: Vec3, q: Quat, lod: Lod, over: Over) =>
  place(out, bracelet(lod, over), pos, armAxes(q), [0, 0, 0], 1);
