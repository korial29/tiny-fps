// The mouse held through the opening film (the user, 2027-01-01: no button up to the caves, its scenes follow
// one another). A browser gives the mouse to a page on a press alone, and the caves may start without one:
// the film takes it at the press that leads to it, which hides the cursor too, and the game takes it over
// from there with no new press (client/play/entry.ts).

export interface Grip {
  /** Asks for the mouse; refused without a press just before, and the film goes on without. */
  take(): void;
  /** Gives it back. */
  release(): void;
}

/** Holds the mouse on `root`, which outlives the scenes. */
export const createGrip = (
  root: HTMLElement,
  on: {
    /** A click while it is held: it reaches `root` itself, not what lies under the cursor. */
    press(): void;
    /** Taken away by Escape, which the browser keeps for itself, or by another window. */
    lost(): void;
  },
): Grip => {
  let wanted = false;
  let held = false;
  const mine = () => document.pointerLockElement == root;
  document.addEventListener('pointerlockchange', () => {
    const was = held;
    held = mine();
    if (held && !wanted) {
      // Granted after the film was left.
      document.exitPointerLock();
    } else if (was && !held && wanted) {
      wanted = false;
      on.lost();
    }
  });
  root.addEventListener('click', e => {
    // A double click is one press: it must not skip two scenes.
    if (mine() && e.target == root && e.detail < 2) {
      on.press();
    }
  });
  return {
    take() {
      wanted = true;
      if (!mine()) {
        // Some browsers return nothing, and some have no pointer lock.
        Promise.resolve(root.requestPointerLock?.()).catch(() => {});
      }
    },
    release() {
      wanted = false;
      if (mine()) {
        document.exitPointerLock();
      }
    },
  };
};
