// Who wears the outfit of the Dictator's guards (guards/, the caves' last level; the user, 2026-12-29).
// Told by the roster's kinds, KIND.GUARD (survival/crawler/kin.ts); nobody by default. The outfit itself comes in the caves'
// chunk (caves/kit.ts): in a match without it, the ones named here are drawn as the marines they are.

/** An id no player has, always a guard: the one the outfit is fitted on while the match loads (draw.ts). */
export const MANNEQUIN = -80;

let guards: ReadonlySet<number> = new Set();

/** The players `ids` alone wear the guards' outfit from now on: men of the marine's role; on any other it changes nothing. */
export const setGuards = (ids: Iterable<number> = []): void => {
  guards = new Set(ids);
};

/** Whether the player `id` wears it. */
export const isGuard = (id: number): boolean => id === MANNEQUIN || guards.has(id);
