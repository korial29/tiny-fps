// The xenomorph's shin pieces that lie on the leg's skin (LEG_SECTIONS, the loft of LEG_X): its
// heel's cord and its tendons, and the striated tube down its front.
import { CHITIN_X } from './data/common';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, XENO_SHIN } from '../rig';
import type { Quat } from '../rig';
import { LEG_SECTIONS } from '../skin/data/pose';
import { LEG_X } from '../skin/xeno';
import type { Out } from '../verts';
import { strand, tubed } from './body';
import { SHIN_CORD, SHIN_TENDONS, SHIN_TUBE, TENDON } from './data/limbs';
import { SIDES } from './data/common';

/** The knee joint's rest height on the man's leg, where LEG_SECTIONS' heights hang from. */
const KNEE_Y = REST[J.PELVIS][1] + REST[J.THIGH_R][1] + REST[J.SHIN_R][1];

/**
 * A point of the leg's skin in the shin joint's frame, at height `h` on the man's rest leg (as
 * LEG_SECTIONS'), `a` radians round from its front toward its outside, `off` out from it: the shin
 * shortened about the knee as the skin is (XENO_SHIN).
 */
export const onLeg = (h: number, a: number, off: number): Vec3 => {
  const i = Math.min(
    Math.max(
      LEG_SECTIONS.findIndex(r => r[0] <= h),
      1,
    ),
    LEG_SECTIONS.length - 1,
  );
  const [p, n] = [LEG_SECTIONS[i - 1], LEG_SECTIONS[i]];
  const u = Math.min(Math.max((p[0] - h) / (p[0] - n[0]), 0), 1);
  const [cx, co, rx, ro] = [1, 2, 3, 4].map(k => p[k] + (n[k] - p[k]) * u);
  // Over its muscles' lobes (LEG_LOBES).
  const k = LEG_X.bulge?.(h, a) ?? 1;
  return [
    cx - REST[J.THIGH_R][0] - REST[J.SHIN_R][0] + (rx * k + off) * Math.sin(a),
    (h - KNEE_Y) * XENO_SHIN,
    -(co + (ro * k + off) * Math.cos(a)),
  ];
};

/** A line down the shin's skin: [round from its front, from and to heights], half sunk, `r` thick at each point. */
const down = ([a, h0, h1]: number[], radii: number[]) =>
  radii.map((r, i) => onLeg(h0 + ((h1 - h0) * i) / (radii.length - 1), a, -r * 0.5));

/**
 * Its tendons on a shin joint: the heel's cord down the back of the shin, and one down each side
 * of its front, lying on its skin (the eighth pass, 2026-12-08: they sank inside the thicker calf
 * where they stood at fixed offsets from the bone).
 */
export const sinews = (out: Out, at: Vec3, q: Quat, lod: number) => {
  const n = SIDES[0][lod];
  const cord = [0.014, 0.011, 0.01, 0.012].map(r => r * TENDON);
  strand(out, at, q, down(SHIN_CORD, cord), cord, n, CHITIN_X);
  // Far, the front's two alone.
  for (const t of SHIN_TENDONS.slice(0, lod ? undefined : 2)) {
    const r = [0.006, 0.007, 0.006, 0.007].map(v => v * TENDON);
    strand(out, at, q, down(t, r), r, n, CHITIN_X);
  }
  // A striated tube down the front of the shin (the user, 2026-11-16), between its two tendons.
  if (lod) {
    const r = [0.005, 0.009, 0.0095, 0.009, 0.008, 0.004];
    tubed(out, at, q, down(SHIN_TUBE, r), r, n);
  }
};
