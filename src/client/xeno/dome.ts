// The xenomorph's dome: the egg of its carapace behind the face (skull() in head.ts), a rigid piece
// on the head joint, and the mottle over the whole carapace. It was a loft of the skin (CREST in
// skin/lofts.ts) in one region colour; a piece of its own takes a colour at each vertex.
import { fbm } from '../../shared/maths/noise';
import { sheet } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { GLOSS, MOTTLED, STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { CREST_E } from '../skin/lofts';
import { bindOf } from '../skin/pose';
import { ease } from '../shape/ease';
import { pow } from '../shape/vec';
import { room } from '../verts';
import type { Out } from '../verts';
import { on } from './common';
import {
  BLEND,
  CAP,
  CAP_RINGS,
  CROWN,
  DUSK,
  DOME_STEPS,
  EGG,
  EGG_END,
  EGG_W,
  EGG_WMAX,
  MOTTLE_DARK,
  MOTTLE_K,
  MOTTLE_LIGHT,
  MOTTLE_SEED,
  TILT,
} from './data/dome';
import { EA, EB, EY, HEAD_UP, SHELL } from './data/head';

/** The height of the face's middle at rest (the head joint's, 1.62, and HEAD_UP over it). */
const FACE_Y = 1.62 + HEAD_UP + EY;

/** The egg's outline in the head's frame: (z, y) points round it, from its level layout turned by TILT. */
const OUTLINE = Array.from({ length: 1024 }, (_, i): [number, number] => {
  const a = (i / 1024) * 2 * Math.PI;
  // Its rear half a superellipse of exponent EGG_END: a blunt, fully rounded end.
  const e = 2 / (Math.cos(a) > 0 ? EGG_END : 2);
  const u = Math.max(Math.cos(a), 0);
  // How far back along its rear half, 0 to 1: bent down there (EGG.bend) and curled forward.
  const f = pow(u, e);
  const s = EGG.back + (u ? EGG.aft * f - EGG.curl * f ** 4 : EGG.fore * pow(Math.cos(a), e));
  // Its top flatter and its underside higher, its end hooked down (EGG.hook, its underside most)
  // and swollen to a round knob (EGG.knob).
  const y =
    EGG.up +
    EGG.half *
      (Math.sin(a) > 0 ? EGG.flat : EGG.under) *
      (1 - EGG.taper * u * u + EGG.knob * f ** 8) *
      pow(Math.sin(a), e) -
    EGG.bend * f ** EGG.drop -
    EGG.hook * f ** 6 * (1 - Math.sin(a)) * 0.5;
  const [c, n] = [Math.cos(TILT), Math.sin(TILT)];
  return [s * c + y * n, y * c - s * n];
});
/** The dome's length behind the face's edge, metres, before the head is grown: the egg's back end. */
export const CREST_LEN = Math.max(...OUTLINE.map(p => p[0]));
/** The egg's top and bottom at z behind the face's edge (the vertical through it crosses it twice). */
const eggAt = (z: number): [number, number] => {
  let [top, bot] = [-Infinity, Infinity];
  for (let i = 0; i < OUTLINE.length; i++) {
    const [a, b] = [OUTLINE[i], OUTLINE[(i + 1) % OUTLINE.length]];
    if ((a[0] - z) * (b[0] - z) <= 0 && a[0] != b[0]) {
      const y = a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]);
      [top, bot] = [Math.max(top, y), Math.min(bot, y)];
    }
  }
  return top < bot ? [0, 0] : [top, bot];
};
/** eggAt() tabled once: the dome's sections read it thousands of times at load. */
const TABLE = Array.from({ length: 257 }, (_, i) => eggAt((CREST_LEN * i) / 256));

/**
 * The dome's section `z` behind the face's edge (0 to CREST_LEN), in the rest pose: its centre's
 * height, half width and half height (a superellipse of exponent CREST_E). Its front is the face's
 * rim (EA, EB), eased over BLEND into the egg. mouth.ts lays the hoses and the belly on it.
 */
export const domeAt = (z: number): [number, number, number] => {
  const k = Math.min(Math.max(z / CREST_LEN, 0), 1) * 256;
  const i = Math.min(Math.floor(k), 255);
  const [[t0, b0], [t1, b1]] = [TABLE[i], TABLE[i + 1]];
  const [top, bot] = [t0 + (t1 - t0) * (k - i), b0 + (b1 - b0) * (k - i)];
  const he = Math.max(0, (top - bot) / 2);
  const we = EGG_WMAX * Math.tanh((EGG_W * he) / EGG_WMAX);
  const f = ease(z / BLEND);
  const [t, b] = [EB + (top - EB) * f, -EB + (bot + EB) * f];
  return [FACE_Y + (t + b) / 2, EA + (we - EA) * f, Math.max(0, (t - b) / 2)];
};

/**
 * How the dome's section changes a metre behind the face's edge, over its first close strip: its
 * centre's height, half width and half height. The face's rim takes its normal from it (skull()).
 */
export const RIM = (() => {
  const d = CREST_LEN * Math.sin(Math.PI / 2 / DOME_STEPS[3][0]);
  const [a, b] = [domeAt(0), domeAt(d)];
  return [0, 1, 2].map(i => (b[i] - a[i]) / d);
})();

/** The section's slope along z (centre, half width, half height), from either side. */
const slope = (z: number) => {
  const e = 1e-4;
  const [z0, z1] = [Math.max(z - e, 0), Math.min(z + e, CREST_LEN)];
  const [a, b] = [domeAt(z0), domeAt(z1)];
  return [0, 1, 2].map(i => (b[i] - a[i]) / (z1 - z0));
};

/**
 * The dome on the head joint (`head`, `q`): rings of its superellipse sections from the face's edge
 * back to the egg's round end, closer together toward it, the end a point. Its normals from the
 * surface's own equation, so its gloss runs smooth into the face's rim. Its last stretch a round
 * cap (2026-12-08, the user: a knob, a curled finger's end, not a blade): from CAP of its length
 * on, the section there closed by a half ellipsoid along its curve, CAP_RINGS rings.
 */
export const dome = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const rest = bindOf(0)[J.HEAD];
  const [K, N] = DOME_STEPS[lod];
  const E = CREST_E;
  const Z = CREST_LEN * CAP;
  const R = CAP_RINGS[lod];
  /** The ring at z, `t` of the way round the cap past Z (0 its rim, 1 its end). */
  const ring = (z: number, t = 0): Spot[] => {
    const [c, w, h] = domeAt(z);
    const [dc, dw, dh] = t ? [0, 0, 0] : slope(z);
    // The cap's axis: from its rim's centre to the egg's end, down as it hooks.
    const D = [0, domeAt(CREST_LEN)[0] - domeAt(Z)[0], CREST_LEN - Z];
    const d = unit(D as Vec3);
    const [k, l] = [Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2)];
    return Array.from({ length: N }, (_, i): Spot => {
      const a = (i / N) * 2 * Math.PI;
      const [sn, cs] = [Math.sin(a), Math.cos(a)].map(v => pow(v, 2 / E));
      const [A, B] = [sn, cs].map(v => pow(v, E - 1));
      // The gradient of |x / w|^E + |(y - c) / h|^E, times w h: finite as the sections shrink.
      const m = unit([A * h, B * w, -(Math.abs(sn) ** E * dw * h + B * (dc + cs * dh) * w)]);
      const n = unit([
        m[0] * k + d[0] * (1 - k),
        m[1] * k + d[1] * (1 - k),
        m[2] * k + d[2] * (1 - k),
      ]);
      const p: Vec3 = [w * sn * k, c + h * cs * k + D[1] * l - rest[1], z + D[2] * l];
      return [on(head, q, p), turn(q, n)];
    });
  };
  const rows = [
    ...Array.from({ length: K }, (_, k) => ring(Z * Math.sin(((k / K) * Math.PI) / 2))),
    ...Array.from({ length: R }, (_, k) => ring(Z, k / R)),
  ];
  const end = ring(Z, 1)[0];
  sheet([...rows, [end]], SHELL, GLOSS, out);
};

/**
 * The carapace's vertices written to `o` from `from` on (SHELL on GLOSS) mottled: a dark grey-olive
 * marbled with lighter patches, by a noise over the place each has on the head (`at`, `q`), on
 * MOTTLED: on GLOSS, a player's pieces take one colour.
 */
export const mottle = (o: Out, from: number, at: Vec3, q: Quat) => {
  const a = room(o, 0);
  const back: Quat = [-q[0], -q[1], -q[2], q[3]];
  for (let i = from; i < o.length; i += STRIDE) {
    if (Math.abs(a[i + 8] - GLOSS) > 1e-4 || Math.abs(a[i + 6] - SHELL[0]) > 1e-5) {
      continue;
    }
    const p = turn(back, [a[i] - at[0], a[i + 1] - at[1], a[i + 2] - at[2]]);
    const [x, y, z] = p.map(v => v * MOTTLE_K);
    // Darker toward its rear and its lower edges.
    const dusk =
      1 -
      DUSK.rear * ease((p[2] - DUSK.z) / DUSK.span) -
      DUSK.low * ease((DUSK.y - p[1]) / (DUSK.span / 2));
    // Two projections, so no side of the head is a stretched streak, and veins where they meet.
    const n =
      0.6 * fbm(z + 9, y + 9, MOTTLE_SEED, 4) + 0.4 * fbm(x + 9, z * 1.3 + 9, MOTTLE_SEED + 7, 3);
    const vein = 1 - Math.abs(Math.sin((z + 2.5 * n) * 2.1));
    // Larger and lighter patches over the upper half and the front (CROWN).
    const up = CROWN[0] * ease((p[1] - CROWN[1]) / CROWN[2]);
    const t = Math.min(1, ease((n - 0.42 - up) / 0.12) + 0.3 * vein ** 6);
    const [r, g, b] = [0, 1, 2].map(
      j => (MOTTLE_DARK[j] + (MOTTLE_LIGHT[j] - MOTTLE_DARK[j]) * t) * Math.max(dusk, 0.3),
    );
    [a[i + 6], a[i + 7], a[i + 8], a[i + 9]] = [r, g, MOTTLED, b];
  }
};
