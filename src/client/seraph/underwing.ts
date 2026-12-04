// Seraphfall's underwing (docs/SERAPH.md): the feathers the Chains' runners see over their heads,
// drawn only. Unlike a plume (feather.ts), a vane has a thickness: a top shell arched across its
// width and an underside under it, meeting at a thin edge, so that the face seen from under the
// wing looks down and takes Hell's red under-light (seraph-sky/glsl.ts SERAPH_UNDER). Rows pack
// toward the tip, where the outline turns round.
import { cross } from '../brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { ASH, CHAR, PLUME_EDGE, SHAFT } from './constants';
import { across, cast, vaned } from './matter';
import { along, blend, grid, lerp, rnd, sm, soften, tone } from './mesh';

/** Across a vane's underside, from its trailing edge (-1) to its leading edge (1): close round the shaft. */
const ACROSS = [-1, -0.58, -0.18, 0, 0.18, 0.58, 1];
/** Across its top, seen only from the routes over the wing: coarser. */
const OVER = [-1, -0.4, 0.4, 1];

/** A vane's half-width at `t` along it (0 the root, 1 the tip), for a full width of 1: a narrow root, a round tip. */
const outline = (t: number) =>
  t < 0.3 ? 0.3 + 0.7 * sm((t - 0.02) / 0.28) : Math.max(0, 1 - ((t - 0.3) / 0.7) ** 2.2) ** 0.5;

/**
 * Vanes, each from `root` along `dir`, `len` long and `wide` at its widest half: arched across by
 * a fifth of its width, the shaft proud under it, the leading half narrower. `roll` turns it round
 * its shaft, `droop` bends it down toward the tip; `rows` along it. The caller smooths the normals
 * of the batch (`soften` from where it started): vane() only seeds them.
 */
export const vane = (
  o: number[],
  root: Vec3,
  dir: Vec3,
  len: number,
  wide: number,
  roll: number,
  droop: number,
  rows: number,
  id: number,
) => {
  const from = o.length;
  const d = unit(dir);
  const x0 = unit(cross(d, [0, 1, 0]));
  const u0 = cross(x0, d);
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const x: Vec3 = [x0[0] * cr + u0[0] * sr, x0[1] * cr + u0[1] * sr, x0[2] * cr + u0[2] * sr];
  const up: Vec3 = [u0[0] * cr - x0[0] * sr, u0[1] * cr - x0[1] * sr, u0[2] * cr - x0[2] * sr];
  const down: Vec3 = [-up[0], -up[1], -up[2]];
  const pale = 0.88 + 0.22 * rnd(id);
  const t0 = 0.03;
  /** Where row `i` stands along the vane: closer together toward the tip. */
  const at = (i: number) => {
    const s = i / rows;
    return lerp(t0, 1, 0.4 * s + 0.6 * Math.sin((Math.PI / 2) * s));
  };
  const side = (s: number, cs: number[]) =>
    grid(o, rows, cs.length - 1, (i, j) => {
      const t = at(i);
      const c = cs[j];
      const a = Math.abs(c);
      // A notch: the barbs of one row parted from the next, on one side.
      const notch = a == 1 && i > 2 && i < rows - 1 && rnd(id * 37 + i, c) < 0.14 ? 0.8 : 1;
      const w = wide * outline(t) * (c > 0 ? 0.72 : 1) * notch;
      // The barbs lean toward the tip at the edges, the shaft runs on through the middle.
      const tt = Math.min(1, t + (a * w * 0.35) / len);
      const q = along(root, d, len * tt);
      q[1] -= droop * len * tt * tt;
      const arch = 0.2 * w * (1 - c * c);
      const fat = Math.sqrt(w / wide);
      const rib = c == 0 ? fat : 0;
      // The top: the arch, the shaft a little proud. The underside: the arch less the vane's thickness, the shaft well proud.
      const h =
        s > 0
          ? arch + 0.025 * wide * rib
          : arch - 0.035 * w * Math.sqrt(1 - c * c) - 0.07 * wide * rib;
      const p = along(along(q, x, c * w), up, h);
      const shaft = c == 0 ? 0.55 : 0;
      const col = blend(
        blend(blend(ASH, SHAFT, shaft), PLUME_EDGE, a == 1 ? 0.45 : 0),
        CHAR,
        sm(tt * 1.7 - 0.85) * 0.7,
      );
      // The trailing half in the shadow of the next vane, the leading edge and the shaft catching the light.
      const lit = shaft ? 1.2 : c < 0 ? 0.72 + 0.2 * (1 + c) : 0.95 + 0.12 * c;
      return [p, s > 0 ? up : down, tone(col, pale * lit)];
    });
  // The underside first: from the Chains under it, the top's pixels then fail the depth test unshaded.
  side(-1, ACROSS);
  side(1, OVER);
  cast(o, from, q => vaned(d, wide, across(root, q, x)));
};

/** Smooth the normals of the vanes written to `o` since the float `from`: the thin edge keeps its crease. */
export const smooth = (o: number[], from: number) => soften(o, from, 0.3);
