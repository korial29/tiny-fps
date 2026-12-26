// How the Dreadnought stands, as numbers: a channel for each way a joint of its turns (degrees) and for its
// pelvis's place (metres). An act gives the channels it moves, off the ones it stands with; each is then
// chased by a servo of its own (servos.ts), and the legs reach the feet (legs.ts).

/** The channels: how each is chased in data.ts SERVOS. `l`/`r`: its left, its right. */
export const KEYS = [
  // The pelvis off its place: to its right, up, back; its pitch (positive: back) and its roll (to its left).
  ...(['px', 'py', 'pz', 'pp', 'pr'] as const),
  // The hull: pitch, turn off its look, roll. The head: up, to its left.
  ...(['hp', 'hy', 'hr', 'nx', 'ny'] as const),
  // The gun: shoulder ahead, in, out; elbow up, in.
  ...(['rx', 'ry', 'rz', 'ex', 'ey'] as const),
  // The fist: the same (`lz` out is negative), its wrist's bend and its turn.
  ...(['lx', 'ly', 'lz', 'fx', 'fy', 'wx', 'wt'] as const),
  // Its fingers, their roots then their tips: positive shuts.
  ...(['fa', 'fb', 'fc', 'ta', 'tb', 'tc'] as const),
  // The racks up, their doors and the vents open.
  ...(['kr', 'kl', 'dr', 'dl', 'vr', 'vl'] as const),
  // The fist on the floor: how much (0 to 1), and where, to its right and back.
  ...(['on', 'gx', 'gz'] as const),
] as const;
export type Key = (typeof KEYS)[number];
/** What an act moves. */
export type Bits = Partial<Record<Key, number>>;
export type Stance = Record<Key, number>;

/** `a` with `b` put in place of it. */
export const over = (a: Stance, b: Bits): Stance => ({ ...a, ...b });

/** `a` with `k` of `b` laid on it. */
export const plus = (a: Stance, b: Bits, k = 1): Stance => {
  const o = { ...a };
  for (const c in b) {
    o[c as Key] += b[c as Key]! * k;
  }
  return o;
};

/** `a` the share `w` of the way to `b`. */
export const mixed = (a: Stance, b: Stance, w: number): Stance => {
  const o = { ...a };
  for (const c of KEYS) {
    o[c] += (b[c] - a[c]) * w;
  }
  return o;
};

/** The stance at `t` on the way through `keys`, each at its time, by `ease`. */
export const through = (
  keys: readonly (readonly [number, Stance])[],
  t: number,
  ease: (u: number) => number,
): Stance => {
  const n = keys.findIndex(([at]) => at > t);
  if (n <= 0) {
    return n ? keys[keys.length - 1][1] : keys[0][1];
  }
  const [[a, x], [b, y]] = [keys[n - 1], keys[n]];
  return mixed(x, y, ease((t - a) / (b - a)));
};
