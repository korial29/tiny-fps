// What a match loads beside its first frames, all of it told to the loading bar (the user, 2026-12-23:
// the bar takes everything into account): the match shows only once each chunk is in and its pieces
// are built. A new lazy load of a match goes through `wait()`.

/** The longest the bar waits for them once the world is drawn, ms: a stalled network must not keep a player out of a running match. */
export const LOADS_MAX = 15_000;

export interface Loads {
  /** The bar waits for `p`, failed or not: the match goes on without what does not load. */
  wait(p: Promise<unknown> | void): void;
  /** Whether some are still on their way at `now` (ms); never after LOADS_MAX from the first time asked. */
  busy(now: number): boolean;
}

export const createLoads = (): Loads => {
  let left = 0;
  let since: number | undefined;
  return {
    wait(p) {
      if (!p) {
        return;
      }
      left++;
      const done = () => void left--;
      p.then(done, done);
    },
    busy(now) {
      since ??= now;
      return left > 0 && now - since < LOADS_MAX;
    },
  };
};
