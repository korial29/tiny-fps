// Who wears the outfit of the Dictator's guards (guards/, the caves' last level and the palace; the user, 2026-12-29).
// Told by the roster, KIND.GUARD and PlayerInfo.chief (survival/crawler/kin.ts); nobody by default. The outfit itself comes in the guards'
// chunk (kit.ts): in a match without it, the ones named here are drawn as the marines they are.

/** An id no player has, always a guard: the one the outfit is fitted on while the match loads (draw.ts). */
export const MANNEQUIN = -80;

/** Another, their chief: his outfit is made for him alone. */
export const CHIEF_MANNEQUIN = -81;

/** And one who lies dead in their plain from the start (caves/dead/). */
export const FALLEN = -82;

let guards: ReadonlySet<number> = new Set();
/** The chiefs among them, by id. */
let led: ReadonlySet<number> = new Set();
/** Those the harness has for chiefs, and those it gives a halberd. */
const chiefs = new Set<number>([CHIEF_MANNEQUIN]);
const halberds = new Map<number, 1 | 2>();

/** The players `ids` alone wear the guards' outfit from now on, `leads` their chief's: men of the marine's role; on any other it changes nothing. */
export const setGuards = (ids: Iterable<number> = [], leads: Iterable<number> = []): void => {
  led = new Set(leads);
  guards = new Set(ids);
};

/** Whether the player `id` wears it. */
export const isGuard = (id: number): boolean =>
  id === MANNEQUIN || id === CHIEF_MANNEQUIN || id === FALLEN || guards.has(id);

/** Gives the guard `id` their chief's outfit, or takes it from him: the harness's alone. In a match the roster says who he is. */
export const setChief = (id: number, on = true): void => {
  if (on) {
    chiefs.add(id);
  } else {
    chiefs.delete(id);
  }
};
/** Whether the guard `id` is their chief. */
export const isChief = (id: number): boolean => led.has(id) || chiefs.has(id);

/** Puts the halberd in the hands of the guard `id`, in one or in both. The harness alone does: in a match his state says it (attack.ts poled()). */
export const setHalberd = (id: number, hands: 1 | 2): void => void halberds.set(id, hands);
/** In how many hands the harness has him hold it, if it does. */
export const halberdOf = (id: number): 1 | 2 | undefined => halberds.get(id);
