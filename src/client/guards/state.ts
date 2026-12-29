// Who wears the outfit of the Dictator's guards (guards/, the caves' last level; the user, 2026-12-29).
// Told by the roster's kinds, KIND.GUARD (survival/crawler/kin.ts); nobody by default. The outfit itself comes in the caves'
// chunk (caves/kit.ts): in a match without it, the ones named here are drawn as the marines they are.

/** An id no player has, always a guard: the one the outfit is fitted on while the match loads (draw.ts). */
export const MANNEQUIN = -80;

/** Another, their chief: his outfit is made for him alone. */
export const CHIEF_MANNEQUIN = -81;

let guards: ReadonlySet<number> = new Set();
/** The chiefs among them, by id, and those the harness gives a halberd. */
const chiefs = new Set<number>([CHIEF_MANNEQUIN]);
const halberds = new Map<number, 1 | 2>();

/** The players `ids` alone wear the guards' outfit from now on: men of the marine's role; on any other it changes nothing. */
export const setGuards = (ids: Iterable<number> = []): void => {
  guards = new Set(ids);
};

/** Whether the player `id` wears it. */
export const isGuard = (id: number): boolean =>
  id === MANNEQUIN || id === CHIEF_MANNEQUIN || guards.has(id);

/** Gives the guard `id` their chief's outfit, or takes it from him. What he wears alone: no rule knows him from the others. */
export const setChief = (id: number, on = true): void => {
  if (on) {
    chiefs.add(id);
  } else {
    chiefs.delete(id);
  }
};
/** Whether the guard `id` is their chief. */
export const isChief = (id: number): boolean => chiefs.has(id);

/** Puts the halberd in the hands of the guard `id`, in one or in both. The harness alone does: in a match his state says it (attack.ts poled()). */
export const setHalberd = (id: number, hands: 1 | 2): void => void halberds.set(id, hands);
/** In how many hands the harness has him hold it, if it does. */
export const halberdOf = (id: number): 1 | 2 | undefined => halberds.get(id);
