// What only the guards' chief has: his bare head (chief/), his special attacks' moves and light (specials/). The guards' chunk
// gives it (index.ts lead()): he is met on both their maps, the caves and the palace (the user, 2026-12-31).
import type { ChiefPart } from './chief';

/** Empty until led(): nobody is the chief there. */
export const chief: Partial<ChiefPart> = {};

export const led = (part: ChiefPart): void => void Object.assign(chief, part);
