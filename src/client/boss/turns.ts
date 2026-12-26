// Turns about one axis, for a boss's joints. Apart from any boss's own files: a piece of one boss's chunk that another
// imports goes into the main bundle, with all it carries.
import { axis } from '../rig';
import type { Quat } from '../rig';

export const RAD = Math.PI / 180;
export const X = (a: number): Quat => axis([1, 0, 0], a);
export const Y = (a: number): Quat => axis([0, 1, 0], a);
export const Z = (a: number): Quat => axis([0, 0, 1], a);
