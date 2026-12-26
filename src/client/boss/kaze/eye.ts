// The eye of Kazehime's cyclone (docs/KAZEHIME.md): its circle on the floor at the rule's own radius, jade inside its
// line and dark out of it, and the wall of wind round it: arcs of streaks with room between them, so that she and the
// reds are seen through it from both sides and few pixels are drawn. Who stands outside has the wind past him and the
// way back on the floor.
import { EYE } from '../../../shared/boss/kaze/data';
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { leaf } from '../storm/leaf';
import { RIBBON, ribbon } from '../storm/ribbon';
import { chevron, strip } from '../storm/shapes';
import { POINT, circle, point } from '../storm/write';
import { EYE_SIDES, GUSTS, JADE, JADE_DIM, ROSE, STEP, STORM } from './data';
import { FLAT, GROUND, QUAD, within } from './place';
import type { Track } from './track';

const TURN = 2 * Math.PI;
const ROUND = circle(EYE_SIDES);
const { rim, floor, out: OUT, glide } = STORM;
const MOST =
  EYE_SIDES * (2 * QUAD + 3 * POINT + RIBBON) +
  STORM.streaks * STORM.n * RIBBON +
  STORM.leaves * 6 * POINT +
  floor.n * 3 * QUAD +
  OUT.n * RIBBON +
  (OUT.arrows + glide.n) * 12 * POINT;

/** Each streak's own chances, drawn once: its layer, its height, its bearing, its width, its length. */
const OWN = Float64Array.from({ length: STORM.streaks * 5 }, (_, i) =>
  hash(Math.floor(i / 5), i % 5, 51),
);

export const createEye = () => {
  /** How far the wall has turned, radians at a metre's radius: it speeds up as it closes. */
  let [turned, was] = [0, 0];
  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const dt = Math.min(0.1, Math.max(0, now - was));
    was = now;
    if (!T.eye.on) {
      return;
    }
    const [x, z, r] = T.circle(now);
    const [vx, vz, vr] = T.drift();
    turned = (turned + STORM.pace * dt) % (1e4 * TURN);
    const a = room(out, MOST);
    let w = out.length;
    const y = FLAT + 6 * STEP;
    const me = Math.hypot(eye[0] - x, eye[2] - z);
    const outside = me > r;

    // Its line: jade in it, dark and red out of it, teeth of wind that turn along it.
    const k = 0.0011 * Math.max(4, Math.abs(me - r));
    const [r0, r1, r2] = [r - rim.half - k, r + 0.02, r + rim.out + k];
    const spin = turned / Math.max(4, r);
    for (let i = 0; i < EYE_SIDES; i++) {
      const [ax, az, bx, bz] = [ROUND[2 * i], ROUND[2 * i + 1], ROUND[2 * i + 2], ROUND[2 * i + 3]];
      if (!within(x + ax * r, z + az * r) && !within(x + bx * r, z + bz * r)) {
        continue;
      }
      w = side(a, w, x, y, z, ax, az, bx, bz, r0, r1, JADE, JADE);
      w = side(a, w, x, y, z, ax, az, bx, bz, r1, r2, rim.dark, rim.dark);
      if (i % 2 === 0) {
        const b = (i / EYE_SIDES) * TURN + (spin % (TURN / 60));
        const [c, s, c1, s1] = [Math.cos(b), Math.sin(b), Math.cos(b + 0.03), Math.sin(b + 0.03)];
        const [c2, s2] = [Math.cos(b + 0.05), Math.sin(b + 0.05)];
        w = point(a, w, x + c * r2, y, z + s * r2, rim.dark);
        w = point(a, w, x + c1 * r2, y, z + s1 * r2, rim.dark);
        w = point(a, w, x + c2 * (r2 + rim.teeth), y, z + s2 * (r2 + rim.teeth), rim.dark);
        const [fx, fz] = [x + c1 * r, z + s1 * r];
        if (within(fx, fz)) {
          const high = rim.stands * (0.55 + 0.45 * Math.sin(now * 9 + i * 2.1));
          const [gx, gz] = [x + c2 * (r + 0.1), z + s2 * (r + 0.1)];
          const wide = rim.wide * Math.min(1, Math.hypot(fx - eye[0], fz - eye[2]) / 3);
          w = ribbon(a, w, fx, y, fz, gx, y + high, gz, wide, 0, JADE, ROSE, eye);
        }
      }
    }

    // The wind on the floor round it.
    for (let i = 0; i < floor.n; i++) {
      const [u, v] = [hash(i, 1, 52), hash(i, 2, 52)];
      const d = r + 0.9 + floor.reach * u * u;
      const long = (0.8 + 1.6 * v) / d;
      let b = TURN * hash(i, 3, 52) + (turned * (0.5 + 0.4 * v)) / d;
      for (let j = 0; j < 3; j++, b += long / 3) {
        const [ax, az] = [x + Math.cos(b) * d, z + Math.sin(b) * d];
        const [bx, bz] = [x + Math.cos(b + long / 3) * d, z + Math.sin(b + long / 3) * d];
        if (within(ax, az) && within(bx, bz)) {
          const rgb = i % 3 ? floor.dark : floor.rgb;
          w = strip(a, w, ax, FLAT + 4 * STEP, az, bx, bz, floor.half * (i % 3 ? 2 : 1), rgb, eye);
        }
      }
    }

    // The wall: arcs in rows, the far ones darker, that turn and climb.
    for (let i = 0; i < STORM.streaks; i++) {
      const o = i * 5;
      const layer = Math.floor(OWN[o] * STORM.layers);
      const d = r + STORM.from + layer * STORM.gap + 0.4 * OWN[o + 1];
      const climb = (OWN[o + 1] + (now * STORM.climbs) / STORM.high) % 1;
      // Denser at its foot.
      const up = 0.12 + (STORM.high - 0.3) * climb ** 1.7;
      // Thicker with the height, as a funnel's.
      const lean = d + up * 0.12;
      const long = STORM.long * (0.6 + 0.8 * OWN[o + 4]) * Math.min(1, 12 / d);
      const from = TURN * OWN[o + 2] - (-turned * (1 - 0.14 * layer)) / d;
      const rgb = STORM.rgb[layer];
      const fat =
        (STORM.half[0] + (STORM.half[1] - STORM.half[0]) * OWN[o + 3] ** 2) *
        Math.min(1, 6 * climb, 6 * (1 - climb));
      for (let j = 0; j < STORM.n; j++) {
        const [u, v] = [j / STORM.n, (j + 1) / STORM.n];
        const [p, q] = [from + long * u, from + long * v];
        const [ax, az] = [x + Math.cos(p) * lean, z + Math.sin(p) * lean];
        const [bx, bz] = [x + Math.cos(q) * lean, z + Math.sin(q) * lean];
        const [ay, by] = [GROUND + up + 0.35 * u, GROUND + up + 0.35 * v];
        const near = Math.min(1, Math.hypot(ax - eye[0], ay - eye[1], az - eye[2]) / STORM.thins);
        const [h0, h1] = [fat * Math.sin(u * Math.PI) * near, fat * Math.sin(v * Math.PI) * near];
        w = ribbon(a, w, ax, ay, az, bx, by, bz, h0, h1, rgb, rgb, eye);
      }
    }
    for (let i = 0; i < STORM.leaves; i++) {
      const [u, v, m] = [hash(i, 1, 53), hash(i, 2, 53), hash(i, 3, 53)];
      const d = r + 0.5 + 4 * u;
      const b = TURN * v + (turned * (0.75 + 0.3 * m)) / d;
      const up = 0.2 + 6.5 * ((m + now * 0.13 * (0.5 + u)) % 1);
      const [px, pz] = [x + Math.cos(b) * d, z + Math.sin(b) * d];
      const near = Math.min(1, Math.hypot(px - eye[0], GROUND + up - eye[1], pz - eye[2]) / 3);
      w = leaf(a, w, px, GROUND + up, pz, 0.13 * near, now * 6 + i, v, GUSTS.leaf[i % 3], 0.5);
    }

    if (outside) {
      // The wind past who stands in it, square to the way back.
      const [cx, cz] = [(x - eye[0]) / me, (z - eye[2]) / me];
      const [tx, tz] = [cz, -cx];
      const box = 2 * OUT.r;
      for (let i = 0; i < OUT.n; i++) {
        const fold = (q: number) => (((q % 1) + 1) % 1) - 0.5;
        const run = fold(hash(i, 1, 54) + (now * OUT.pace) / box) * box;
        const aside = fold(hash(i, 2, 54)) * box;
        const up = GROUND + 0.2 + OUT.high * hash(i, 3, 54);
        const [px, pz] = [eye[0] + tx * run + cx * aside, eye[2] + tz * run + cz * aside];
        const d = Math.hypot(run, aside, up - eye[1]);
        const half = OUT.half * Math.min(1, (d / 5) ** 2);
        if (d < 1.2) {
          continue;
        }
        const [qx, qz] = [px - tx * OUT.long, pz - tz * OUT.long];
        const rgb = i % 4 ? STORM.rgb[i % 2] : ROSE;
        w = ribbon(a, w, px, up, pz, qx, up - 0.1, qz, half, 0, rgb, rgb, eye);
      }
      // The way back.
      const far = me - r;
      for (let i = 0; i < OUT.arrows; i++) {
        const d = 1.2 + OUT.step * ((i + ((now * 2.2) % 1)) % OUT.arrows);
        const [px, pz] = [eye[0] + cx * d, eye[2] + cz * d];
        if (d < far + 0.8 && within(px, pz)) {
          w = chevron(a, w, px, y + STEP, pz, cx * 0.36, cz * 0.36, -cz * 0.36, cx * 0.36, JADE);
        }
      }
    }
    // As it glides or closes, which way: chevrons in it, behind its line.
    const pace = Math.hypot(vx, vz);
    if (pace > 0.3) {
      const [fx, fz] = [vx / pace, vz / pace];
      for (let i = 0; i < glide.n; i++) {
        const d = r - 0.8 - glide.gap * (glide.n - 1 - i + (1 - ((now * 1.4) % 1)));
        w = chevron(
          a,
          w,
          x + fx * d,
          y,
          z + fz * d,
          fx * 0.5,
          fz * 0.5,
          -fz * 0.6,
          fx * 0.6,
          JADE_DIM,
        );
      }
    } else if (vr < -0.3 && r > EYE.low) {
      for (let i = 0; i < glide.n; i++) {
        const b = Math.atan2(eye[2] - z, eye[0] - x) + (i - 1) * 0.35;
        const [cx, cz] = [Math.cos(b), Math.sin(b)];
        const d = r - 0.7 - 0.7 * ((now * 1.6) % 1);
        w = chevron(
          a,
          w,
          x + cx * d,
          y,
          z + cz * d,
          -cx * 0.5,
          -cz * 0.5,
          -cz * 0.6,
          cx * 0.6,
          JADE,
        );
      }
    }
    out.length = w;
  };
};

/** Writes a side of a band on the floor round (x, z), from the radius `r0` to `r1`. */
const side = (
  a: Parameters<typeof point>[0],
  w: number,
  x: number,
  y: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r0: number,
  r1: number,
  c0: readonly number[],
  c1: readonly number[],
): number => {
  w = point(a, w, x + ax * r0, y, z + az * r0, c0);
  w = point(a, w, x + ax * r1, y, z + az * r1, c1);
  w = point(a, w, x + bx * r1, y, z + bz * r1, c1);
  w = point(a, w, x + ax * r0, y, z + az * r0, c0);
  w = point(a, w, x + bx * r1, y, z + bz * r1, c1);
  w = point(a, w, x + bx * r0, y, z + bz * r0, c0);
  return w;
};
