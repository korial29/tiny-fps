// Where an execution strikes the Dreadnought and holds on (glory/boss/marks.ts), as in joints.ts: metres from the body's place, as neutral.
import type { Places, Spotted } from '../../glory/boss/places';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, JOINTS } from './joints';

const on = (j: number, at: Vec3): Spotted => ({ on: j, at: sub(at, JOINTS[j].at) });

export const PLACES: Places = {
  belly: on(J.HULL, [0, 2.32, -0.86]),
  chest: on(J.HULL, [0, 2.62, -0.86]),
  face: on(J.HEAD, [0, 3.3, -0.88]),
  grip: { ...on(J.HEAD, [0.3, 3.34, -0.62]), out: [1, 0, 0], along: [0, 0.3, 0.95] },
};
