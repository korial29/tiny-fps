// The crawler's stand-in until its own model (the user, 2026-12-12: lot 2 sculpts it): a small black
// body and head on eight long legs, built of the kit's capsules (mesh.ts solid()). On the ground its
// legs step as it runs; latched (`lock`), it sits on its victim's face, the legs round his head. A
// zombie carries one on its head the same way.
import { eyeHeight } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { CRAWLER_MID } from '../../../shared/survival/crawler/data';
import { basis, place, segment, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';

/** Its chitin, a shade under the xenomorph's. */
const BLACK = [0.22, 0.22, 0.24];
/** Metres: the body's length and radii, the head's radius, a leg's reach out and its knee's height. */
const [BODY, BODY_R, HEAD_R, REACH, KNEE] = [0.34, 0.11, 0.07, 0.55, 0.22];
/** Strides a second at a run, and how high a stepping foot lifts. */
const [STRIDES, LIFT] = [9, 0.06];

/**
 * Draws the stand-in into `v`: on the ground at `p`, facing its yaw; latched, on the face of
 * `prey`; `ride` set, on the head of the zombie `p`. `t` is the time in seconds, `lod` 0 to 2.
 */
export const crawler = (
  v: Out,
  p: PlayerState,
  t: number,
  lod: number,
  prey?: PlayerState,
  ride = false,
) => {
  const host = prey ?? (ride ? p : undefined);
  const yaw = prey ? prey.yaw + Math.PI : p.yaw;
  const axes = basis(yaw, 0);
  const [r, , f] = axes;
  // On a face, a little in front of the eyes (it faces him: its forward is his back); on a
  // zombie's head, on top of it; else over its feet.
  const ahead = prey ? 0.14 : 0;
  const at: Vec3 = host
    ? [
        host.x - f[0] * ahead,
        host.y + eyeHeight(host) + (prey ? -0.05 : 0.18),
        host.z - f[2] * ahead,
      ]
    : [p.x, p.y + CRAWLER_MID, p.z];
  const body = solid(lod, BODY, [BODY_R * 0.7, BODY_R, BODY_R * 0.8]);
  place(v, body, at, axes, [0, 0, -BODY / 2], 1, BLACK);
  place(v, solid(lod, 0, [HEAD_R]), at, axes, [0, 0.02, BODY / 2 + HEAD_R * 0.6], 1, BLACK);
  const leg = solid(lod, 1, [0.018, 0.012], [1, 1]);
  const pace = Math.hypot(p.vx, p.vz) > 0.5 && !host ? t * STRIDES : 0;
  // Held round a head, the legs reach less far and hang down.
  const [reach, knee, drop] = host ? [0.2, 0.1, -0.12] : [REACH, KNEE, -CRAWLER_MID];
  for (let k = 0; k < 8; k++) {
    const side = k < 4 ? 1 : -1;
    const along = ((k % 4) - 1.5) * 0.08;
    // Alternate legs step together, as a spider's do.
    const lift = Math.max(0, Math.sin(pace * Math.PI + (k % 2) * Math.PI + (k < 4 ? 0 : Math.PI)));
    const splay = (k % 4) - 1.5;
    const hip: Vec3 = [
      at[0] + r[0] * side * BODY_R * 0.7 + f[0] * along,
      at[1],
      at[2] + r[2] * side * BODY_R * 0.7 + f[2] * along,
    ];
    // Each leg splays a little forward or back of the side, by its place along the body.
    const [sx, sz] = [r[0] * side + f[0] * splay * 0.5, r[2] * side + f[2] * splay * 0.5];
    const n = Math.hypot(sx, sz) || 1;
    const kneeAt: Vec3 = [
      hip[0] + (sx / n) * reach * 0.5,
      hip[1] + knee,
      hip[2] + (sz / n) * reach * 0.5,
    ];
    const foot: Vec3 = [
      hip[0] + (sx / n) * reach,
      hip[1] + drop + lift * LIFT,
      hip[2] + (sz / n) * reach,
    ];
    segment(v, leg, hip, kneeAt, [0, 1, 0], 1, 1, BLACK);
    segment(v, leg, kneeAt, foot, [0, 1, 0], 1, 1, BLACK);
  }
};
