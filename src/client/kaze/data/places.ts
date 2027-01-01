// Where an execution strikes Kazehime and holds on (glory/boss/marks.ts), as in joints.ts: metres from the body's place, as neutral.
import type { Places, Spotted } from '../../glory/boss/places';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, JOINTS } from './joints';

const on = (j: number, at: Vec3): Spotted => ({ on: j, at: sub(at, JOINTS[j].at) });

export const PLACES: Places = {
  belly: on(J.CHEST, [0, 1.84, -0.13]),
  chest: on(J.CHEST, [0, 2.05, -0.15]),
  face: on(J.HEAD, [0, 2.6, -0.14]),
  grip: { ...on(J.HEAD, [0.1, 2.64, 0]), out: [1, 0, 0], along: [0, 0.5, 0.87] },
  shoulders: [on(J.CHEST, [-0.2, 2.13, -0.09]), on(J.CHEST, [0.2, 2.13, -0.09])],
};
