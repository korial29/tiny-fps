// A boss's body as numbers: a channel for each way it is posed, a spring of its own after each, which passes its
// mark and comes back. What knocks it is a push on their speeds. Generic: kaze/acts/stance.ts names hers.
import { sway } from '../gait/spring';

export type Channels<K extends string> = Record<K, number>;
export type Some<K extends string> = Partial<Record<K, number>>;

/** `a` with `b` put in place of it. */
export const over = <K extends string>(a: Channels<K>, ...b: Some<K>[]): Channels<K> =>
  Object.assign({ ...a }, ...b) as Channels<K>;

/** `a` with `k` of `b` laid on it. */
export const plus = <K extends string>(a: Channels<K>, b: Some<K>, k = 1): Channels<K> => {
  const o = { ...a };
  for (const c in b) {
    o[c] += b[c]! * k;
  }
  return o;
};

/** `a` the share `w` of the way to `b`. */
export const mixed = <K extends string>(a: Channels<K>, b: Channels<K>, w: number): Channels<K> => {
  if (w <= 0 || w >= 1) {
    return w <= 0 ? a : b;
  }
  const o = { ...a };
  for (const c in o) {
    o[c] += (b[c] - a[c]) * w;
  }
  return o;
};

/** The stance at `t` on the way through `keys`, each at its time, by `ease`. */
export const through = <K extends string>(
  keys: readonly (readonly [number, Channels<K>])[],
  t: number,
  ease: (u: number) => number,
): Channels<K> => {
  const n = keys.findIndex(([at]) => at > t);
  if (n <= 0) {
    return n ? keys[keys.length - 1][1] : keys[0][1];
  }
  const [[a, x], [b, y]] = [keys[n - 1], keys[n]];
  return mixed(x, y, ease((t - a) / (b - a)));
};

/** Each channel's place and its speed, side by side, in the order of the names. */
export type Springs = number[];
export const springs = <K extends string>(names: readonly K[], b: Channels<K>): Springs =>
  names.flatMap(k => [b[k], 0]);

/** Pushes them by `k` of `by` (a second); `at`: each name's place (places()). */
export const kick = <K extends string>(s: Springs, at: Channels<K>, by: Some<K>, k = 1): void => {
  for (const c in by) {
    s[at[c] + 1] += by[c]! * k;
  }
};
export const places = <K extends string>(names: readonly K[]): Channels<K> =>
  Object.fromEntries(names.map((k, i) => [k, 2 * i])) as Channels<K>;

/** `s` after `to`, `dt` seconds on, each at its own stiffness times `w` and damping (`rates`). */
export const chase = <K extends string>(
  names: readonly K[],
  s: Springs,
  to: Channels<K>,
  rates: Readonly<Record<K, readonly [stiff: number, damping: number]>>,
  dt: number,
  w: number,
): Channels<K> => {
  const o = {} as Channels<K>;
  names.forEach((k, i) => {
    const [stiff, damping] = rates[k];
    o[k] = sway(s, 2 * i, to[k], stiff * w, dt, damping);
  });
  return o;
};
