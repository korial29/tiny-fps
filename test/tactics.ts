// Test helper: full forces to lay out a tactics match with, by index into SQUAD_TYPES (Assault,
// Scouts, Heavy). A match of its own starts smaller (tactics/vehicles/shop.ts startOf()).
import type { Force } from '../src/shared/tactics/force';

export const FULL_FORCE: Force = [0, 1, 2];
/** Both sides' in createMatch()'s options. */
export const FULL = { player: { force: FULL_FORCE }, enemy: { force: FULL_FORCE } };
/** Both sides' in createTactics()'s options. */
export const FULL_FORCES = { forces: [FULL_FORCE, FULL_FORCE] } as const;
