import type { Vec3 } from '../../mesh';
import { rest } from '../../rig';

export const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const PREY: Vec3 = [0, 0, -1];
/** The xenomorph at the origin facing a little off its prey a metre ahead (-z). */
export const xeno = () => ({ ...rest([0, 0, 0], 0.3), hips: [0, -0.1, 0] as Vec3 });
