// The flak shotgun's shell clip (the user, 2026-12-02: "the two shells come in a clip, like the
// real ones for break-action shotguns"): a thin dark strip that joins the two shells' rims low
// under their middles, flush with their heads' faces, with a small tab out to the left for the
// left hand's fingers. It is part of the shells' block (shells()): carried with them, chambered
// with them, thrown out with them at the next eject. No DOM.
import type { Vec3 } from '../../mesh';
import { BARREL_X } from './constants';

/**
 * The strip's outline across the heads' faces (the blockout's metres, the shells' space: x right,
 * y up, the heads' faces at z 0, their noses toward -z), a convex hexagon: from under the right
 * rim's middle, where it is hidden in the rim, left under the left rim's and out past its edge
 * (0.0112) as the tab, rounded off short of the barrel's flank (0.038 out of the middle). Its band
 * is 4 mm high, its middle 6.5 mm under the heads' middles, where the strip shows only between the
 * rims.
 */
const OUTLINE: [number, number][] = [
  [BARREL_X + 0.0026, -0.0085],
  [BARREL_X + 0.0026, -0.0045],
  [-0.031, -0.0045],
  [-0.0365, -0.0055],
  [-0.0365, -0.0075],
  [-0.031, -0.0085],
];
/**
 * How deep the strip is, back and front: 1.2 mm under the rims' faces to 1.6 mm, their thickness,
 * so that it lies in the groove before them as a real clip does and the rims show where it crosses
 * them. It never stands out of the heads: chambered, it lies in the breech face's rim recess, clear
 * of the action's face as the gun shuts over it.
 */
export const CLIP_Z: [number, number] = [-0.0012, -0.0016];
/** The tab's middle, where the fingers pinch it: the blockout's metres, the shells' space. */
export const CLIP_TAB: Vec3 = [-0.034, -0.0065, -0.0014];
/** Dark blued steel, lit plainly (layer -1): not to catch the eye beside the brass. */
const DARK = [0.07, 0.075, 0.085];
/**
 * How far the long edges' normals lean toward the faces: lit as if the strip's edges were
 * rounded off, at no cost in vertices.
 */
const ROUND = 0.6;

/**
 * The clip's vertices (STRIDE 10, the blockout's metres; shells() grows them with the shells):
 * the two faces, four triangles each, and the six sides, two each: 60 vertices.
 */
export const flakClip = (): number[] => {
  const out: number[] = [];
  const put = ([x, y, z]: Vec3, n: Vec3) => {
    const l = Math.hypot(...n);
    out.push(x, y, z, n[0] / l, n[1] / l, n[2] / l, DARK[0], DARK[1], -1, DARK[2]);
  };
  const [back, front] = CLIP_Z;
  const m = OUTLINE.length;
  // The faces, fanned from the first corner: the back toward +z, the front toward -z.
  for (let i = 1; i < m - 1; i++) {
    for (const j of [0, i, i + 1]) {
      put([OUTLINE[j][0], OUTLINE[j][1], back], [0, 0, 1]);
    }
    for (const j of [0, i + 1, i]) {
      put([OUTLINE[j][0], OUTLINE[j][1], front], [0, 0, -1]);
    }
  }
  // The sides, each edge's outward normal leant ROUND toward the face it meets.
  for (let i = 0; i < m; i++) {
    const [a, b] = [OUTLINE[i], OUTLINE[(i + 1) % m]];
    const o: [number, number] = [b[1] - a[1], a[0] - b[0]];
    const l = Math.hypot(...o);
    const [ox, oy] = [o[0] / l, o[1] / l];
    const [ab, bb, af, bf]: Vec3[] = [
      [a[0], a[1], back],
      [b[0], b[1], back],
      [a[0], a[1], front],
      [b[0], b[1], front],
    ];
    const [nb, nf]: Vec3[] = [
      [ox, oy, ROUND],
      [ox, oy, -ROUND],
    ];
    put(ab, nb);
    put(af, nf);
    put(bb, nb);
    put(bb, nb);
    put(af, nf);
    put(bf, nf);
  }
  return out;
};
