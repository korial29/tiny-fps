// Where an execution strikes the Dreadnought and holds on (glory/boss/marks.ts), as in joints.ts: metres from the body's place, as neutral.
import type { Places, Spotted } from '../../glory/boss/places';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, JOINTS } from './joints';

const on = (j: number, at: Vec3): Spotted => ({ on: j, at: sub(at, JOINTS[j].at) });

export const PLACES: Places = {
  belly: on(J.HULL, [0, 2.1, -0.83]),
  chest: on(J.HULL, [0, 2.05, -0.84]),
  face: on(J.HULL, [-0.1, 2.54, -0.96]),
  grip: { ...on(J.HULL, [0.2, 2.6, -0.95]), out: [0.25, 0.1, -0.96], along: [-0.5, 0.86, 0] },
  // The rims of its breast plates, either side of the eye it bites at.
  shoulders: [on(J.HULL, [-0.3, 2.6, -0.94]), on(J.HULL, [0.3, 2.6, -0.94])],
};
