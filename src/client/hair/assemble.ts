// The woman's hair (the user, 2026-11-11): five styles made in code, one per player (styleOf()),
// laid on the skull of skin.ts and carried by the head joint: a ponytail, a bob, a bun, a braid
// tied back, a shaved side under a swept top. Each is a shell over the scalp down to its own line
// (never over the face or the ears' front) and, for three of them, a piece behind the head that
// hangs no lower than the chin, so nothing reaches the collar or the shoulder plates. A tail and a
// braid sway a little with the run. Under the moon's helmet no hair is drawn: it is tucked in.
// The man's short crop and full cut (the user, 2026-12-31; men/) are made the same way.
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { HAIR_ROOT, HAIR_SPAN } from '../mesh';
import type { Vec3 } from '../mesh';
import { TOP } from '../skin/head';
import { bindOf } from '../skin/pose';
import { room } from '../verts';
import type { Out } from '../verts';
import { swayOf } from '../render/store';
import type { Pieces } from '../render/store';
import { clamp } from './maths';
import { scaleOf } from './constants';
import { closeMesh, closeOf } from './close';
import { make } from './strands';
import {
  STRAND_SPAN,
  SWAY_BACK,
  SWAY_BREATH,
  SWAY_BREATH_HZ,
  SWAY_SIDE,
  SWAY_SPEED,
  SWAY_UP,
  SWING_ROOT,
} from './data';

const made = new Map<number, Float32Array>();
/** The style's rest mesh (make()), built once per style and fineness. */
export const tress = (style: number, fine: boolean) => {
  const key = style * 2 + +fine;
  let m = made.get(key);
  if (!m) {
    made.set(key, (m = make(style, fine)));
  }
  return m;
};

/**
 * How a runner's tail or braid swings, in the head's frame (to her right, up, back), metres at its
 * tip: side to side with her stride (`phase`, 0 to 1), back and a little up with her speed (m/s),
 * a breath when she stands (`t` seconds).
 */
export const sway = (phase: number, speed: number, t: number): Vec3 => {
  const k = clamp(speed / SWAY_SPEED);
  return [
    SWAY_SIDE * k * Math.sin(2 * Math.PI * phase) + SWAY_BREATH * Math.sin(t * SWAY_BREATH_HZ),
    SWAY_UP * k * Math.abs(Math.cos(2 * Math.PI * phase)),
    SWAY_BACK * k,
  ];
};

/**
 * Appends the hair `style` in `rgb` on the head joint at `at` turned by `q` (see solve()),
 * at level of detail `lod` (0 far), its loose end moved by `swing` (sway()). Close (`lod` 3) it is
 * strands (closeOf()): into `gpu`, the frame's pieces, when given, the shader swaying them at the
 * time `time`; else into `out`, swayed here the same way.
 */
export const hair = (
  out: Out,
  at: Vec3,
  q: Quat,
  style: number,
  rgb: number[],
  lod: number,
  swing: Vec3 = [0, 0, 0],
  time = 0,
  gpu?: Pieces,
) => {
  if (lod > 2) {
    if (gpu) {
      gpu.push({ m: closeMesh(style), q, t: at, k: 1, h: { rgb, sw: swing, t: time } });
      return;
    }
    const c = closeOf(style);
    let w = out.length;
    const d = room(out, c.length);
    for (let i = 0; i < c.length; i += 10, w += 10) {
      const [dx, dy, dz] = swayOf(c, i, time, swing);
      const p = turn(q, [c[i] + dx, c[i + 1] + dy, c[i + 2] + dz]);
      const n = turn(q, [c[i + 3], c[i + 4], c[i + 5]]);
      d[w] = at[0] + p[0];
      d[w + 1] = at[1] + p[1];
      d[w + 2] = at[2] + p[2];
      d[w + 3] = n[0];
      d[w + 4] = n[1];
      d[w + 5] = n[2];
      d[w + 6] = rgb[0] * c[i + 6];
      d[w + 7] = rgb[1] * c[i + 6];
      d[w + 8] = c[i + 8];
      d[w + 9] = rgb[2] * c[i + 6];
    }
    out.length = w;
    return;
  }
  const m = tress(style, lod > 0);
  const o = bindOf(0)[J.HEAD];
  const scale = scaleOf(style);
  let w = out.length;
  const dst = room(out, (m.length / 8) * 10);
  for (let i = 0; i < m.length; i += 8, w += 10) {
    const s = m[i + 7] ** SWING_ROOT;
    const p = turn(q, [
      (m[i] - o[0]) * scale + swing[0] * s,
      (m[i + 1] - o[1]) * scale + swing[1] * s,
      (m[i + 2] - o[2]) * scale + swing[2] * s,
    ]);
    const n = turn(q, [m[i + 3], m[i + 4], m[i + 5]]);
    const k = m[i + 6];
    dst[w] = at[0] + p[0];
    dst[w + 1] = at[1] + p[1];
    dst[w + 2] = at[2] + p[2];
    dst[w + 3] = n[0];
    dst[w + 4] = n[1];
    dst[w + 5] = n[2];
    dst[w + 6] = rgb[0] * k;
    dst[w + 7] = rgb[1] * k;
    // Where along its strand: the shader takes the strand's way from it (HAIR_ROOT).
    dst[w + 8] = HAIR_ROOT - HAIR_SPAN * clamp((TOP - m[i + 1]) / STRAND_SPAN);
    dst[w + 9] = rgb[2] * k;
  }
  out.length = w;
};
