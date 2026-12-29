// Where the caves' floor is a lawn (docs/CAVES.md "The look"): bright green grass from wall to wall, big mushrooms
// along its edges, after the caves of "Revenant" (the user, 2026-12-28).
import { GROUND, inClearing } from '../../../shared/caves/outside.data';
import type { Vec3 } from '../../mesh';

/** A round of lawn on the floor at `at`, metres; rounds that touch make one lawn. */
export interface Lawn {
  at: Vec3;
  r: number;
}

const lawn = (east: number, south: number): Vec3 => {
  const [x, z] = inClearing(east, south);
  return [x, GROUND, z];
};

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
  // Down the gorge, patches with bare stone between (2026-12-29).
  { at: [18.4, 35, 52], r: 4.2 },
  { at: [27, 35, 50.4], r: 3.4 },
  { at: [35.4, 35.5, 45], r: 4.6 },
  { at: [36, 36, 37], r: 3.2 },
  { at: [35.6, 36, 23.6], r: 3.4 },
  { at: [40.4, 35.25, 15.6], r: 4.4 },
  { at: [48, 34.75, 11], r: 4.8 },
  { at: [54.6, 34.25, 11.4], r: 3.6 },
  { at: [64, 33.75, 16.6], r: 3 },
  { at: [58.6, 34, 34.8], r: 3.6 },
  { at: [55.4, 34.5, 40.6], r: 4.6 },
  { at: [55.4, 35, 48.6], r: 4.6 },
  { at: [60.6, 35, 53], r: 4 },
  // The clearing, from cliff to cliff (the user, 2026-12-29).
  { at: [66.4, 35, 54], r: 4.2 },
  { at: lawn(-9.4, 0), r: 15 },
  { at: lawn(9.4, 0), r: 15.4 },
  { at: lawn(0, 0), r: 18.6 },
];
