// The pistol's clicks, waiting for their steps (the user, 2026-12-12: a shot for every click). A
// step reads the button once, so a click shorter than a step, or the gap between two fast ones,
// would go unseen: each press and each release gets a step of its own, in order.

/** The flips kept at most, three clicks: past it the oldest click is dropped, so none fires long after. */
const FLIPS = 6;

export interface Clicks {
  /** The button went down (true) or up. */
  flip(down: boolean): void;
  /** Whether the next step holds the trigger; `held`, the button now, when no flip waits. */
  next(held: boolean): boolean;
  /** The step is taken: its flip is done. */
  shift(): void;
  clear(): void;
}

export const createClicks = (): Clicks => {
  let flips: boolean[] = [];
  let last = false;
  return {
    flip(down) {
      if (down === last) {
        return;
      }
      last = down;
      flips.push(down);
      if (flips.length > FLIPS) {
        flips.splice(0, 2);
      }
    },
    next: held => flips[0] ?? held,
    shift: () => void flips.shift(),
    clear() {
      flips = [];
      last = false;
    },
  };
};
