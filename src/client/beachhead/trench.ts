// The trenches behind the bunkers (shared/beachhead/trenches.ts), as a plain layout: the banks and the
// walls of rammed earth and the fire steps of timber on their own boxes, to walk and judge the network
// (the user, 2026-12-22). The revetments, the duckboards and the rounds' equipment come after it.
import { PARAPETS } from '../../shared/beachhead/parapet';
import type { Vec3 } from '../mesh';
import { section, skin } from '../shape/sweep';
import { EARTH } from './data';
import { flat } from './paint';

const [X, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 0, 1],
];

/** Every wall and fire step. */
export const trenches = (): number[] => {
  const o: number[] = [];
  for (const { min, max, top } of PARAPETS) {
    const [cx, cz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    const at = (y: number) =>
      section([cx, y, cz], X, Z, (max[0] - min[0]) / 2, (max[2] - min[2]) / 2, 8, EARTH.e);
    const rgb = top === EARTH.step ? EARTH.timber : EARTH.wall;
    skin(o, [at(min[1]), at(max[1])], flat(rgb));
    skin(o, [at(max[1]), [[cx, max[1], cz]]], flat(rgb === EARTH.wall ? EARTH.bank : rgb));
  }
  return o;
};
