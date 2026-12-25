// Where the Jarl lands, on the sand: the disc of the rule's radius (LEAP_R) that fills from its middle,
// full as he touches it, with fangs on its rim for who sees it from its edge; then the sand he throws up.
import { LEAP_R } from '../../../shared/boss/jarl/data';
import { hash } from '../../../shared/maths/hash';
import { FLOOR } from '../../beams/floor';
import { STRIDE, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { POINT, band, circle, point } from '../storm/write';
import { DUST, FANGS, MARK, SIDES } from './data';
import type { Patch } from './patch';

const ROUND = circle(SIDES);

/** The vertices of a mark: the dark disc in two bands, the fill in two, its front, the rim, two triangles a fang. */
export const MARK_POINTS = SIDES * 6 * 6 + FANGS.n * 6;

const [fill, front] = [
  [0, 0, 0],
  [0, 0, 0],
];

/** Appends the mark laid on `p`, `k` of its time run, `left` seconds before he lands, seen from `eye`. */
export const drawMark = (out: Out, p: Patch, k: number, left: number, eye: Vec3): void => {
  const a = room(out, MARK_POINTS * POINT);
  let w = out.length;
  const { x, y, z, up } = p;
  const hot = Math.max(0, 1 - left / MARK.last);
  for (let i = 0; i < 3; i++) {
    fill[i] = MARK.fill[i] + (MARK.hot[i] - MARK.fill[i]) * hot;
    front[i] = MARK.front[i] + (MARK.hot[i] - MARK.front[i]) * hot;
  }
  const [h, inner] = [y + MARK.lift, LEAP_R - MARK.rim];
  const r = inner * k;
  const f = r * (1 - MARK.edge);
  w = band(a, w, ROUND, x, h, z, 0, LEAP_R / 2, MARK.base, MARK.base, 1, up);
  w = band(a, w, ROUND, x, h, z, LEAP_R / 2, LEAP_R, MARK.base, MARK.base, 1, up);
  w = band(a, w, ROUND, x, h + MARK.step, z, 0, f / 2, fill, fill, 1, up);
  w = band(a, w, ROUND, x, h + MARK.step, z, f / 2, f, fill, fill, 1, up);
  w = band(a, w, ROUND, x, h + MARK.step, z, f, r, fill, front, 1, up);
  w = band(a, w, ROUND, x, h + 2 * MARK.step, z, inner, LEAP_R, MARK.ring, MARK.ring, 1, up);
  // The fangs turn to the eye, at least one of the pixel mode's pixels wide.
  const [dx, dz] = [x - eye[0], z - eye[2]];
  const d = Math.hypot(dx, dz) || 1;
  const wide = Math.max(FANGS.w, FLOOR.k * d);
  const [sx, sz] = [(-dz / d) * wide, (dx / d) * wide];
  const grown = Math.min(FANGS.far, Math.max(1, d / FANGS.from));
  const high = (FANGS.h[0] + (FANGS.h[1] - FANGS.h[0]) * k) * grown;
  for (let j = 0; j < FANGS.n; j++) {
    const own = hash(j, 3, 71);
    const spoke = Math.floor(((j + 0.6 * own) * SIDES) / FANGS.n) % SIDES;
    const [c, s] = [ROUND[2 * spoke], ROUND[2 * spoke + 1]];
    const [fx, fz] = [x + c * (LEAP_R - 0.08), z + s * (LEAP_R - 0.08)];
    const fy = h + up(spoke, LEAP_R);
    const tall = high * (0.7 + 0.5 * hash(j, 5, 72));
    const lean = FANGS.lean * (0.6 + 0.8 * own);
    const [tx, tz] = [fx - c * lean, fz - s * lean];
    // A dark fang with the lit one in it.
    w = point(a, w, fx - sx * 1.7, fy, fz - sz * 1.7, FANGS.foot);
    w = point(a, w, fx + sx * 1.7, fy, fz + sz * 1.7, FANGS.foot);
    w = point(a, w, tx, fy + tall * 1.15, tz, FANGS.foot);
    const [nx, nz] = [(-dx / d) * 0.04, (-dz / d) * 0.04];
    w = point(a, w, fx + nx - sx * 0.8, fy, fz + nz - sz * 0.8, front);
    w = point(a, w, fx + nx + sx * 0.8, fy, fz + nz + sz * 0.8, front);
    w = point(a, w, tx + nx, fy + tall * 0.9, tz + nz, FANGS.tip);
  }
  out.length = w;
};

/** A ball of radius 1 in few sides, x, y, z and its normal each: a puff. */
const BALL = Float64Array.from(
  smooth(
    [
      [0, -1],
      [0.8, -0.55],
      [0.8, 0.55],
      [0, 1],
    ],
    6,
  ),
);
export const DUST_POINTS = (DUST.n * BALL.length) / 6;

/** Appends the sand he threw up as he landed in the middle of `p`, `age` seconds since: off the floor all round, gone in DUST.life. */
export const drawDust = (out: Out, p: Patch, age: number): void => {
  if (age < 0 || age >= DUST.life) {
    return;
  }
  const a = room(out, DUST_POINTS * STRIDE);
  let w = out.length;
  const u = age / DUST.life;
  const gone = (1 - Math.exp(-DUST.slows * age)) / DUST.slows;
  const swell = Math.sqrt(Math.min(1, u / DUST.goes));
  const left = 1 - Math.max(0, (u - DUST.goes) / (1 - DUST.goes)) ** 1.5;
  for (let j = 0; j < DUST.n; j++) {
    const [h0, h1, h2] = [hash(j, 1, 73), hash(j, 2, 73), hash(j, 3, 73)];
    const way = ((j + h0) * 2 * Math.PI) / DUST.n;
    const far = 0.5 + (DUST.out[0] + (DUST.out[1] - DUST.out[0]) * h1) * gone;
    const rise = (DUST.up[0] + (DUST.up[1] - DUST.up[0]) * h2) * gone;
    const size = (DUST.size[0] + (DUST.size[1] - DUST.size[0]) * swell) * left * (0.5 + h0);
    const [px, pz] = [p.x + Math.cos(way) * far, p.z + Math.sin(way) * far];
    const py = p.y + size * 0.4 + Math.max(0, rise - (DUST.fall / 2) * age * age);
    const tint = 0.88 + 0.2 * h2;
    for (let i = 0; i < BALL.length; i += 6) {
      a[w] = px + BALL[i] * size;
      a[w + 1] = py + BALL[i + 1] * size * 0.75;
      a[w + 2] = pz + BALL[i + 2] * size;
      const shade = BALL[i + 1] < 0 ? tint * DUST.under : tint;
      a[w + 3] = BALL[i + 3];
      a[w + 4] = BALL[i + 4];
      a[w + 5] = BALL[i + 5];
      a[w + 6] = DUST.rgb[0] * shade;
      a[w + 7] = DUST.rgb[1] * shade;
      a[w + 8] = -2;
      a[w + 9] = DUST.rgb[2] * shade;
      w += STRIDE;
    }
  }
  out.length = w;
};
