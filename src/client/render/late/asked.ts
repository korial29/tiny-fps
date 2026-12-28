// What a drawing would build (store.ts mesh(), flesh.ts), put aside instead of built: a player who
// joins a match has his own pieces fitted (soldier/rehearse.ts) a piece at a time, not a level at once.
import type { Slices } from '../../shape/slices';

let list: (() => Slices<unknown>)[] | undefined;

/** Puts `build` aside when a drawing is asked what it needs (asked()): it then draws nothing for it. Else false: it is to be built now. */
export const aside = (build: () => Slices<unknown>): boolean => !!list?.push(build);

/** The builds `draw` misses, in its order: none is made, and what it drew is to be thrown away. */
export const asked = (draw: () => void): (() => Slices<unknown>)[] => {
  const missed = (list = [] as (() => Slices<unknown>)[]);
  try {
    draw();
  } finally {
    list = undefined;
  }
  return missed;
};
