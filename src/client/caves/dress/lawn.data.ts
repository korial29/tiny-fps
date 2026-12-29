// Where the caves' floor is a lawn (docs/CAVES.md "The look"): bright green grass from wall to wall, big mushrooms
// along its edges, after the caves of "Revenant" (the user, 2026-12-28).
import type { Vec3 } from '../../mesh';

/** A round of lawn on the floor at `at`, metres; rounds that touch make one lawn. */
export interface Lawn {
  at: Vec3;
  r: number;
}

export const LAWNS: readonly Lawn[] = [
  // The calm between the stream's fight and the crystals: 30 m of it, up from y 5.75 to y 8.25.
  { at: [-24.6, 6, -47.6], r: 4.4 },
  { at: [-25.2, 6.5, -51.6], r: 4 },
  { at: [-21, 6.75, -55], r: 4.4 },
  { at: [-16.4, 7, -56.6], r: 4.6 },
  { at: [-12.4, 7.25, -51], r: 3 },
  { at: [-10.6, 7.5, -56.4], r: 4.2 },
  { at: [-5.8, 7.75, -54], r: 4 },
  { at: [-2.8, 8, -52], r: 3.4 },
  // The last bend before the daylight.
  { at: [-10.6, 34.75, 41], r: 2.4 },
  { at: [-9, 35, 44.4], r: 2.8 },
  { at: [-6.6, 35, 47.4], r: 2.8 },
  // The clearing, from cliff to cliff (the user, 2026-12-29).
  { at: [18.4, 35, 52], r: 4.2 },
  { at: [31.6, 35, 50], r: 15 },
  { at: [50.4, 35, 50], r: 15.4 },
  { at: [41, 35, 50], r: 18.6 },
];
