// Building a piece once: its level of detail and the cache of what was built under a key.

/** A level of detail: 0 far, 1 near, 2 close. */
export type Lod = 0 | 1 | 2;

const built = new Map<string, number[]>();

/**
 * The vertices `make()` builds, built the first time `key` is asked and kept: later calls return
 * the same array (do not change it). The key names the piece and everything it depends on (its
 * level of detail, build, side). ninja/parts.ts once(), where the ninja's weapons and armour use it.
 */
export const once = (key: string, make: () => number[]) => {
  let v = built.get(key);
  if (!v) {
    built.set(key, (v = make()));
  }
  return v;
};
