// What each builder of Kazehime's parts works with: how fine it builds, the state she is seen in, and where
// its pieces go: rigid on a joint, or bent round one (the cloth, the hair, the sleeves of her arms).
import { mirrored } from '../dread/forge';
import { weave } from './cloth';
import type { Cloth } from './cloth';
import type { Chain } from './data/joints';
import { JOINTS } from './data/joints';

/** The state a part is built in. */
export interface State {
  /** How fine: 0 far, 1 near, 2 close. */
  q: number;
  /** EYE OF THE CYCLONE: her robes torn, her face cracked, her circle broken. */
  torn: boolean;
  /** Her lights out. */
  dead: boolean;
}
export interface Bench extends State {
  /** The vertices that ride whole on the joint `j`, or bend round it, as she hangs at rest. */
  on: (j: number, bent?: boolean) => number[];
}
export type Build = (b: Bench) => void;

/** The number for the level at hand: far, near, close. */
export const by = <T>(b: State, ...n: readonly [T, T, T]): T => n[b.q];

/** Weaves `c`, its `v` counted in the joints of the chain, each piece bent round its own: half a bone on each side of it. */
export const hang = (b: Bench, { j }: Pick<Chain, 'j'>, c: Cloth): void =>
  weave(c, v => {
    const k = Math.min(j.length - 1, Math.max(0, Math.floor(v + 0.5)));
    return b.on(j[k], JOINTS[j[k]].parent >= 0);
  });
/** The rows of a chain of `n` joints from `a` to `z`, `per` a bone: always one where two pieces meet. */
export const rows = (a: number, z: number, per: number): number[] => {
  const v = new Set([a, z]);
  const half = Math.max(1, Math.round(per / 2)) * 2;
  for (let i = Math.ceil(a * half); i <= z * half; i++) {
    v.add(i / half);
  }
  return [...v].sort((x, y) => x - y);
};

/** The left ones are the right ones in a mirror: `build` makes the right's joints `pairs[i][0]`. */
export const twin =
  (build: Build, pairs: readonly (readonly [number, number])[]): Build =>
  b => {
    const kept = new Map<string, number[]>();
    const right = new Map(pairs);
    build({
      ...b,
      on: (j, bent) => {
        const key = `${j} ${+!!bent}`;
        let v = kept.get(key);
        if (!v) {
          kept.set(key, (v = []));
        }
        return v;
      },
    });
    for (const [key, v] of kept) {
      const [j, bent] = key.split(' ').map(Number);
      const [r, l] = [b.on(j, !!bent), b.on(right.get(j) ?? j, !!bent)];
      const m = mirrored(v);
      for (let i = 0; i < v.length; i++) {
        r.push(v[i]);
      }
      for (let i = 0; i < m.length; i++) {
        l.push(m[i]);
      }
    }
  };
