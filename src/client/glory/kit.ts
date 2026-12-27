// The glory kills' moves come in a chunk of their own (kills.ts), as the classes' (classes/kit.ts): asked
// for with them and in before the match, which its loading bar waits for. The code in the entry and in
// the classes' and the weapons' chunks reaches it through `glory`, whose every field is missing until
// the chunk is in: each use is guarded, and without it a kill is drawn as it was before the moves,
// watched from outside.
import type { Kills } from './kills';

/** The moves' code, once loadGlory() is done; empty before. */
export const glory: Partial<Kills> = {};

/** Fills `glory`: the tests' setup does it at once (test/glory.ts). */
export const fillGlory = (k: Partial<Kills>) => {
  Object.assign(glory, k);
};

/** Whether `glory` is filled. */
export const gloryReady = () => !!glory.createGlory;

let loading: Promise<void> | undefined;

/** Loads the moves' chunk, once: every call gets the same promise, until it fails. */
export const loadGlory = (): Promise<void> =>
  (loading ??= import('./kills').then(
    m => fillGlory(m.kills),
    e => {
      loading = undefined;
      throw e;
    },
  ));

/** Runs `then` with the moves in, at once when they are, or once their load has failed: no match is lost for want of them. */
export const withGlory = (then: () => void, load = loadGlory) => {
  if (gloryReady()) {
    then();
  } else {
    void load()
      .catch(() => {})
      .then(then);
  }
};
