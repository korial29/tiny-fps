// Where the caves' floor is a lawn (docs/CAVES.md "The look"): bright green grass from wall to wall, big mushrooms
// along its edges, after the caves of "Revenant" (the user, 2026-12-28).
import type { Vec3 } from '../../mesh';

/** A round of lawn on the floor at `at`, metres; rounds that touch make one lawn. */
export interface Lawn {
  at: Vec3;
  r: number;
}

export const LAWNS: readonly Lawn[] = [];
