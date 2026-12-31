// What only the guards' chief has: his bare head (chief/), his special attacks' moves and light (specials/). The caves' chunk
// gives it (caves/caves.ts lead()), so that a map he never comes to, the palace, does not load it.
import type { ChiefPart } from './chief';

/** Empty until led(): nobody is the chief there. */
export const chief: Partial<ChiefPart> = {};

export const led = (part: ChiefPart): void => void Object.assign(chief, part);
