// The Jarl's two trophies (the user, 2027-01-01: most of the skulls go): one clamped on his left shoulder's plate, one on his
// belt's, each under a strap of steel (skull.ts).
import { GILT, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { tube } from '../shape/sweep';
import { RIDE } from './data/wear';
import { BRONZE, EDGE, IRON, METAL } from './data/paint';
import { TROPHIES } from './data/trophies';
import type { Trophy } from './data/trophies';
import { skullAt } from './skull';
import type { Tailor } from './skin';

/** A skull, the plate behind it and the band over its crown. */
const clamped = ({ at: [x, y, z], k, turns, back }: Trophy, lod: number): number[] => {
  const o = skullAt([x, y, z], k, turns, lod);
  const yaw = turns[1];
  const out: Vec3 = [-Math.sin(yaw), 0, -Math.cos(yaw)];
  const side: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  if (lod) {
    const n = lod > 2 ? 9 : 5;
    const band = Array.from({ length: n }, (_, i): Vec3 => {
      const a = (i / (n - 1) - 0.5) * 3.3;
      const [r, h] = [0.083 * k * Math.sin(a), 0.094 * k * Math.cos(a)];
      return [x + side[0] * r, y + 0.006 * k + h, z + side[2] * r];
    });
    tube(
      o,
      band,
      () => [0.006, 0.014 * k],
      5,
      () => mix(IRON, EDGE, 0.3),
      out,
      false,
      METAL,
    );
  }
  // The stud that holds it to the plate under it.
  const foot: Vec3 = [x - out[0] * back, y, z - out[2] * back];
  tube(
    o,
    [foot, [x, y, z]],
    () => [0.05 * k],
    lod > 2 ? 8 : 5,
    () => BRONZE,
    [0, 1, 0],
    false,
    GILT,
  );
  return o;
};

export const trophies = (t: Tailor, lod: number) => {
  const [worn, belted] = TROPHIES.map(s => clamped(s, lod));
  t.hang(worn, [J.CHEST, J.ARM_L, RIDE]);
  t.solid(belted, J.PELVIS);
};
