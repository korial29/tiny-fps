// Seraphfall's ruins (docs/SERAPH.md): each wall's own frame, and the stone it is drawn in. A wall is
// drawn in (s, y, d): s along it, y up, d into it from its inner face (0), the face toward the flag;
// d over THICK is past its outer face, over the void. Red's; ruin.ts mirrors blue's.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { WALLS, type Wall } from '../../../shared/seraph/ruins';
import { LEVEL } from '../../../shared/seraph/frame';
import { blend } from '../../shape/vec';
import { ease } from '../../shape/ease';
import { noise, tone } from '../mesh';
import { CAMP_EMBER, CAMP_SCORCH, FROST, RIME } from '../data';
import { LIME, LIME_DARK } from './data';

export type Frame = {
  /** The world's point at (s, y, d). */
  at: (s: number, y: number, d: number) => Vec3;
  /** The world's direction of (s, y, d). */
  dir: (s: number, y: number, d: number) => Vec3;
  /** The world's box of the local one. */
  box: (s0: number, y0: number, d0: number, s1: number, y1: number, d1: number) => [Vec3, Vec3];
};

/** The frame of red's wall `w`: the back's inner face looks toward -z, the west's toward +x, the east's toward -x. */
export const frameOf = (w: Wall): Frame => {
  const { x, z } = WALLS[w];
  const map =
    w == 'back'
      ? (s: number, y: number, d: number, o: number): Vec3 => [s, y, o * z[0] + d]
      : w == 'west'
        ? (s: number, y: number, d: number, o: number): Vec3 => [o * x[1] - d, y, s]
        : (s: number, y: number, d: number, o: number): Vec3 => [o * x[0] + d, y, s];
  return {
    at: (s, y, d) => map(s, y, d, 1),
    dir: (s, y, d) => map(s, y, d, 0),
    box: (s0, y0, d0, s1, y1, d1) => {
      const [a, b] = [map(s0, y0, d0, 1), map(s1, y1, d1, 1)];
      return [
        [0, 1, 2].map(k => Math.min(a[k], b[k])) as Vec3,
        [0, 1, 2].map(k => Math.max(a[k], b[k])) as Vec3,
      ];
    },
  };
};

/**
 * The stone at `p` facing `n`: pale limestone mottled, streaked by rain down the walls, soiled at
 * the foot. `burnt` (0 to 1) is how near the broken top it is: red's scorched there, blue's rimed,
 * and blue's tops frosted wherever they face the sky.
 */
export const stone = (p: Vec3, n: Vec3, red: boolean, burnt = 0) => {
  const streak = noise([p[0] * 1.3, 0, p[2] * 1.3]);
  let c = blend(LIME, LIME_DARK, 0.22 * noise(p, 0.35) + 0.3 * streak * streak);
  c = tone(c, (0.86 + 0.16 * noise(p, 1.7)) * (1 - 0.2 * ease(1 - (p[1] - LEVEL.perch) / 1.4)));
  // Under a block's lip, darker: Hell's glow would line every course in orange.
  c = tone(c, 1 - 0.6 * ease(-n[1] / 0.7));
  const up = ease((n[1] - 0.35) / 0.5);
  if (red) {
    c = blend(c, CAMP_SCORCH, 0.7 * burnt + 0.15 * up);
  } else {
    c = blend(c, RIME, Math.min(0.85, 0.75 * up + 0.4 * burnt));
  }
  return c;
};

/** The faint glow along a broken edge: an ember's on red's, the frost's on blue's (layer -2). */
export const glow = (red: boolean, k: number) => tone(red ? CAMP_EMBER : FROST, k);

/** A unit normal from its local (s, y, d) components. */
export const normal = (f: Frame, s: number, y: number, d: number) => unit(f.dir(s, y, d));
