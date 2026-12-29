// One choice of the Display options and where it comes from, the first there is: the visit's (a URL
// parameter), the player's own (kept in localStorage), Auto's pick for this machine (auto/), the default.

export interface Setting<T> {
  /** The value drawn. */
  value(): T;
  /** The player's own choice: kept, and told to the watchers; an unknown one is ignored. */
  set(next: T): void;
  /** Whether the player, or the visit, chose it: Auto then leaves it alone. */
  byHand(): boolean;
  /** Forgets the player's choice and the visit's: Auto's pick is drawn, or the default. */
  release(): void;
  /** Auto's pick, drawn where nothing is chosen by hand; undefined for none. */
  pick(next: T | undefined): void;
  /** Draws `next` for a measure (auto/burst.ts), telling no one, until it is called with none. */
  hold(next: T | undefined): void;
  /** Calls `watch` on every change of the value; returns the way to stop. */
  watch(watch: (value: T) => void): () => void;
}

/** Storage throws when blocked, or is absent: none then. */
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** Keeps `v` under `key`, or drops the key. */
const keep = (key: string, v: string | undefined) => {
  try {
    if (v === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, v);
    }
  } catch {
    // Not kept.
  }
};

/** The choice among `values` kept as `store`, forced for a visit by `?param=`, `fallback` when there is none. */
export const createSetting = <T extends string | number>(
  values: readonly T[],
  store: string,
  param: string,
  fallback: T,
): Setting<T> => {
  const read = (v: string | null) => values.find(x => `${x}` === v);
  let hand =
    read(new URLSearchParams(globalThis.location?.search).get(param)) ?? read(stored(store));
  let auto: T | undefined;
  let held: T | undefined;
  const watchers = new Set<(value: T) => void>();
  const chosen = () => hand ?? auto ?? fallback;
  const tell = (was: T) => {
    if (chosen() !== was) {
      watchers.forEach(w => w(chosen()));
    }
  };
  return {
    value: () => held ?? chosen(),
    set(next) {
      if (values.includes(next)) {
        hand = next;
        keep(store, `${next}`);
        watchers.forEach(w => w(next));
      }
    },
    byHand: () => hand !== undefined,
    release() {
      const was = chosen();
      hand = undefined;
      keep(store, undefined);
      tell(was);
    },
    pick(next) {
      const was = chosen();
      auto = next;
      tell(was);
    },
    hold: next => void (held = next),
    watch(watch) {
      watchers.add(watch);
      return () => void watchers.delete(watch);
    },
  };
};
