// Long builds cut into slices: a generator that yields between two parts of its work, so that what
// a match builds late (render/late/) is spread over its frames. The same builds run whole behind
// the loading screen. No DOM.

/** A build worked out a part at a time: it yields where it may be left until later. */
export type Slices<T> = Generator<undefined, T, undefined>;

/** What `g` builds, all of it now. */
export const whole = <T>(g: Slices<T>): T => {
  for (;;) {
    const n = g.next();
    if (n.done) {
      return n.value;
    }
  }
};

/**
 * What `book` keeps under `k`, built once by `make`. Built whole by another while this one was
 * under way, the other's is kept: what is made from it is found by its identity.
 */
export function* kept<T>(book: T[], k: number, make: () => Slices<T>): Slices<T> {
  if (book[k]) {
    return book[k];
  }
  const made = yield* make();
  return (book[k] ??= made);
}

/** `make()` as a step of a warm-up (render/shots.ts Step): a slice a call, true while there is more. */
export const sliced = (make: () => Slices<unknown>): (() => boolean) => {
  let g: Slices<unknown> | undefined;
  return () => {
    const { done } = (g ??= make()).next();
    if (done) {
      g = undefined;
    }
    return !done;
  };
};
