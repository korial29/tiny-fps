// What each builder of the Dreadnought's parts works with: how fine it builds, the state it is seen in, and
// where its pieces go, one list of vertices a joint.
import type { Vec3 } from '../mesh';
import type { Barrel } from './barrel';
import type { PlateSize } from './forge';
import type { Limb } from './data/limbs';
import type { State } from './paint';
import { mirrored } from './forge';

/** A builder's word: how fine (State.q: 0 far, 1 near, 2 close), in which state, and where its pieces go. */
export interface Bench extends State {
  /** The vertices that ride on the joint `j`, as it stands. */
  on: (j: number) => number[];
}
export type Build = (b: Bench) => void;

/** The number for the level at hand: far, near, close. */
export const by = <T>(b: Bench, ...n: readonly [T, T, T]): T => n[b.q];

/** A plate's sizes at the level at hand. */
export const sized = (b: Bench, thick: number, back = false): PlateSize => ({
  ...{ thick, back },
  bevel: Math.min(0.022, thick * 0.4),
  step: by(b, 0.55, 0.2, 0.1),
  rings: by(b, 1, 1, 3),
});

/** The body of `l` from `at` toward `to`, `front` its 0 degrees. */
export const limb = (l: Limb, at: Vec3, to: Vec3, front: Vec3): Barrel => ({
  ...{ at, front, square: l.square, stations: l.stations },
  dir: [to[0] - at[0], to[1] - at[1], to[2] - at[2]],
});

/** The left one is the right one in a mirror, each on its own joints. */
export const twin =
  (build: Build, pairs: readonly (readonly [number, number])[]): Build =>
  b => {
    const kept = new Map(pairs.map(([r]) => [r, [] as number[]]));
    build({ ...b, on: j => kept.get(j)! });
    for (const [r, l] of pairs) {
      const v = kept.get(r)!;
      const [a, z] = [b.on(r), b.on(l)];
      const m = mirrored(v);
      for (let i = 0; i < v.length; i++) {
        a.push(v[i]);
        z.push(m[i]);
      }
    }
  };
