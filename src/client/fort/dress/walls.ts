// What the dresses' buildings share: a storey's faces with their openings, bands round them, posts.
import type { House } from '../../../shared/fort/houses';
import type { Vec3 } from '../../mesh';
import { patch, swept } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import type { Ink } from '../../yard/kit';
import { buried, cornersOf, face, on, opening, planOf, sidesOf, sills } from '../house';
import type { Face, Profile } from '../house';

/** The faces one may see. */
const seen = (h: House) => sidesOf(h).filter(([side]) => !buried(side, h));

/** The walls outside up a profile, round corners and openings included. */
export const shell = (wall: Ink, trim: Ink, h: House, profile: Profile) => {
  for (const [side, at, a, b] of seen(h)) {
    const holes = h.holes[side] ?? [];
    face(wall, at, a, b, profile, holes);
    holes.forEach(q => opening(wall, trim, at, q, h.t, sills(h, q)));
  }
  cornersOf(h).forEach(c => swept(wall, c, profile));
};

/** A second skin over their foot, cut by the openings alone: a base course. */
export const plinth = (k: Ink, h: House, profile: Profile) => {
  for (const [side, at, a, b] of seen(h)) {
    face(k, at, a, b, profile, h.holes[side] ?? []);
  }
  cornersOf(h).forEach(c => swept(k, c, profile));
};

/** A beam all round at the height `y`, `t` half its height, `o` how far it stands out. */
export const beam = (k: Ink, h: House, y: number, t: number, o: number) =>
  swept(k, planOf(h), [
    [0, y - t],
    [o, y - t + 0.02],
    [o, y + t - 0.02],
    [0, y + t],
  ]);

/** The bays of a side, `w` wide or so: its face, from, to; whether an opening is in it between y0 and y1. */
export const bays = (h: House, w: number) =>
  seen(h).flatMap(([side, at, a, b]) => {
    const n = Math.max(1, Math.round((b - a) / w));
    return Array.from({ length: n }, (_, i) => {
      const [p, q] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
      return {
        at,
        p,
        q,
        open: (y0: number, y1: number, pad = 0.35) =>
          (h.holes[side] ?? []).some(
            o => o[1] > p - pad && o[0] < q + pad && o[3] > y0 && o[2] < y1,
          ),
      };
    });
  });

/** A building's outline less its side against the west wall, where the loft's room goes over it: one open line. */
export const offWest = (h: House): readonly Rim[] => {
  const plan = planOf(h);
  const i = plan.findIndex((p, j) => {
    const q = plan[j + 1];
    return q && p[0] === h.x0 && q[0] === h.x0 && Math.abs(p[1] - q[1]) > 1;
  });
  return i < 0 ? plan : [...plan.slice(i + 1), ...plan.slice(1, i + 1)];
};

/** A frame on a wall's face: x along it, y up, z out of it. */
export const onFace =
  (at: Face) =>
  ([s, y, o]: Vec3): Vec3 =>
    on(at, s, y, o);

/** A flat strip on a face, `o` out of it. */
export const strip = (
  k: Ink,
  [x0, y0]: [number, number],
  [x1, y1]: [number, number],
  o: number,
) => {
  const v = (x: number, y: number) => [[x, y, o] as Vec3, [0, 0, 1] as Vec3, x, y] as const;
  patch(k, [v(x0, y0), v(x1, y0), v(x1, y1), v(x0, y1)]);
};

/** The frame of a piece's long face, `b` off its middle, on the side `e`: x along it, z out of it. */
export const turned =
  (to: (p: Vec3) => Vec3, e: number, b: number) =>
  ([x, y, z]: Vec3): Vec3 =>
    to([e * x, y, e * (b + z)]);

/** The grain of what `draw` puts out turned upright. */
export const upright = ({ out }: Ink, draw: () => void) => {
  const from = out.length;
  draw();
  for (let i = from; i < out.length; i += 10) {
    [out[i + 6], out[i + 7]] = [out[i + 7], out[i + 6]];
  }
};

/** An outline walked in even steps: points, their way out. */
export const paced = (plan: readonly Rim[], step: number): Rim[] => {
  const out: Rim[] = [];
  let left = step / 2;
  for (let i = 1; i < plan.length; i++) {
    const [a, b] = [plan[i - 1], plan[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = left;
    for (; d < l; d += step) {
      const t = d / l;
      const mix = (j: number) => a[j] + (b[j] - a[j]) * t;
      const g = Math.hypot(mix(2), mix(3)) || 1;
      out.push([mix(0), mix(1), mix(2) / g, mix(3) / g]);
    }
    left = d - l;
  }
  return out;
};

/** What `draw` puts out made to glow of itself by `rgb`, linear. */
export const glowing = (k: Ink, rgb: readonly number[], draw: (k: Ink) => void) => {
  const from = k.out.length;
  draw(k);
  for (let i = from; i < k.out.length; i += 10) {
    [k.out[i + 6], k.out[i + 7], k.out[i + 8], k.out[i + 9]] = [rgb[0], rgb[1], -2, rgb[2]];
  }
};
