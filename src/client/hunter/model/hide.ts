// The Hunter's hide: its colours and its round spots.
import { STRIDE, cross, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { rng } from '../../../shared/maths/rng';
import { ease as fade } from '../../gait/maths';
import { bell } from '../../shape/bell';
import { HEAD_RISE, HIDE, HIDE_LIGHT, HIDE_SPOT, SPOTS, stature } from '../constants';
import { SPOT_GROW, SPOT_R, SPOT_SEED } from '../data/marine';

/**
 * His hide's colour (the user, 2026-11-24) at `p` in the runner's metres, its normal's z `nz`, on the
 * arm and the leg by `arm` and `leg`, its patches fainter by `calm`, and how thick its round spots are there (spots()): olive,
 * lightened to a green beige over the pecs and the abs, and broken by dark green spots that gather
 * on the flanks, the back and the limbs.
 */
export function hideAt(
  [px, py, pz]: Vec3,
  nz: number,
  arm = 0,
  leg = 0,
  calm = 0,
): [number[], number] {
  const flanks = Math.min(1, Math.abs(px) / 0.33);
  const front = Math.max(0, -nz);
  // The same on his two sides.
  const mx = Math.abs(px);
  const pigment =
    0.5 +
    0.5 *
      Math.sin(47 * mx + 17 * py + 1.7 * Math.sin(23 * pz - 27 * py)) *
      Math.cos(33 * py - 29 * pz + 0.9 * Math.sin(35 * mx));
  const fine =
    0.5 +
    0.5 *
      Math.sin(173 * mx - 131 * py + 2.1 * Math.sin(97 * pz + 61 * mx)) *
      Math.cos(149 * pz + 113 * py);
  const belly =
    front *
    (1 - arm) *
    (1 - leg) *
    bell(px, 0.21) *
    fade((py - 1.0) / 0.08) *
    fade((1.47 - py) / 0.07);
  const midline = 0.087 * bell(px, 0.018) * bell(py - 1.32, 0.18);
  const dark = Math.max(flanks, arm, 0.8 * leg, Math.min(1, Math.max(0, nz) * 1.4));
  const spots =
    (1 - calm) *
    fade((pigment - 0.42) / 0.2) *
    (0.25 + 0.75 * dark) *
    (1 - 0.75 * belly) *
    (0.6 + 0.4 * fine);
  const shade = 0.95 - 0.16 * flanks + 0.1 * front - midline;
  return [
    mix(mix(HIDE, HIDE_LIGHT, belly), HIDE_SPOT, 0.55 * spots).map(c => c * shade),
    (0.12 + 0.88 * dark) * (1 - 0.85 * belly),
  ];
}

/**
 * The hide of the bare head and its neck at `p` in their build space, `n` its normal: the body's own, its
 * sides broken by the spots as the flanks and the arms are, and by `more` of them everywhere.
 */
export const headHide = ([x, y, z]: Vec3, n: Vec3, more = 0) =>
  hideAt(
    [x / (0.9 * stature), (y + HEAD_RISE) / stature, z / (0.92 * stature)],
    n[2],
    Math.min(1, more + 0.7 * Math.abs(n[0])),
  );

// The hide's spots (the user, 2026-11-24, after a reference picture): small round dark green dots,
// the same on his two sides, thick on the flanks, the back and the limbs and thinning out over the
// chest. Each is a flat hexagon laid on a triangle of his right side's skin, a hair over it, and
// its mirror on his left. `faces` gives each triangle's place in `skin` and how thickly it is
// spotted (0 to 1).
export function spots(skin: number[], faces: [number, number][]): number[] {
  const mesh: number[] = [];
  // A fixed sequence: the same spots at every build.
  const random = rng(SPOT_SEED);
  for (const [start, thick] of faces) {
    const [a, b, c] = [0, 1, 2].map(
      k => skin.slice(start + k * STRIDE, start + k * STRIDE + 6) as number[],
    );
    if (a[0] + b[0] + c[0] < 0.012) {
      continue;
    }
    const ab = sub(b as never, a as never),
      ac = sub(c as never, a as never);
    const area = Math.hypot(...cross(ab, ac)) / 2;
    for (let n = Math.floor(SPOTS * thick * area + random()); n > 0; n--) {
      let u = random(),
        v = random();
      if (u + v > 1) {
        [u, v] = [1 - u, 1 - v];
      }
      const at = a.map((x, k) => x + u * (b[k] - x) + v * (c[k] - x));
      const normal = unit([at[3], at[4], at[5]]);
      const side = unit(
        Math.abs(normal[1]) < 0.9 ? [normal[2], 0, -normal[0]] : [0, normal[2], -normal[1]],
      );
      const up = cross(normal, side);
      const radius = SPOT_R + SPOT_GROW * random() ** 2;
      const corner = (i: number): Vec3 => {
        const turn = (Math.PI * i) / 3,
          x = radius * Math.cos(turn),
          y = radius * Math.sin(turn);
        return [0, 1, 2].map(k => at[k] + 0.002 * normal[k] + x * side[k] + y * up[k]) as Vec3;
      };
      // Four triangles from one corner: a third fewer vertices than a fan round the middle.
      for (let i = 1; i < 5; i++) {
        const fan = [corner(0), corner(i), corner(i + 1)];
        for (const mirror of [1, -1]) {
          // The mirrored triangle is wound the other way round, to face out as well.
          for (const p of mirror > 0 ? fan : [fan[0], fan[2], fan[1]]) {
            mesh.push(
              mirror * p[0],
              p[1],
              p[2],
              mirror * normal[0],
              normal[1],
              normal[2],
              HIDE_SPOT[0],
              HIDE_SPOT[1],
              -1,
              HIDE_SPOT[2],
            );
          }
        }
      }
    }
  }
  return mesh;
}
