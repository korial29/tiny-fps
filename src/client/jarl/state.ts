// Who the Jarl is and how he is seen (docs/JARL.md): what the fight tells his model. Unset, nobody.

/** How he is armed: his axe in hand, his hands bare while it flies, his two claws once it broke. */
export const ARMS = { AXE: 0, BARE: 1, CLAWS: 2 } as const;

/** His look: how he is armed (ARMS), and whether the war mask is on; off, his face. */
export interface JarlLook {
  arms: number;
  mask: boolean;
}

/** His three states in the fight's order: the hunt, the hunt with the axe out, the rage. */
export const LOOKS: readonly JarlLook[] = [
  { arms: ARMS.AXE, mask: true },
  { arms: ARMS.BARE, mask: true },
  { arms: ARMS.CLAWS, mask: false },
];

let who: number | undefined;
let look: JarlLook = LOOKS[0];

/** The runner `id` is the Jarl, seen as `l`; nobody is with none. */
export const setJarl = (id: number | undefined, l: JarlLook = LOOKS[0]): void => {
  [who, look] = [id, l];
};
/** The Jarl's look when the runner `id` is he. */
export const jarlOf = (id: number): JarlLook | undefined => (id === who ? look : undefined);
