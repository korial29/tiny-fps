// The combat helmet a ranked marine wears from the rank of ARMOR_STEPS' 'helmet' (the user,
// 2026-12-17): a rounded shell over the skull, cut straight across the brow, down over the ears
// as ear guards and up a little at the nape, a rolled rim along its edge and a dark liner inside.
// Built once per level of detail and colour in the head joint's frame (metres, -z the front) with
// the helmet kit's sheets (helmet/maths.ts), then placed where the head is.
import { GLOSS, aim, cross, place, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Out } from '../../verts';
import { pow, sheet } from '../../helmet/maths';
import type { Spot } from '../../helmet/maths';
import { ease, span } from '../../shape/ease';
import { EDGE, HELMET, HELMET_DETAIL, LINER, RIM, RIM_COLOR, SHELL_SHADE } from './data';

const TOP = HELMET.c[1] + HELMET.r[1];

/** The shell's lower edge at the turn `a` (radians from the front, + to the right). */
export const edgeAt = (a: number) => {
  const t = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  const down = ease(span(t, EDGE.fall[0], EDGE.fall[1]));
  const up = ease(span(t, EDGE.rise[0], EDGE.rise[1]));
  return EDGE.brow + (EDGE.ear - EDGE.brow) * down + (EDGE.nape - EDGE.ear) * up;
};

/** How far out the shell is at height y, a share of its half width and depth. */
const girth = (y: number) => {
  const [, cy] = HELMET.c;
  if (y >= cy) {
    const q = HELMET.e[1];
    return Math.max(1 - ((y - cy) / HELMET.r[1]) ** q, 0) ** (1 / q);
  }
  return 1 + HELMET.flare * ((cy - y) / (cy - EDGE.ear)) ** 2;
};

/** The shell's outer surface at the turn `a` and height y. */
export const shellAt = (a: number, y: number): Vec3 => {
  const g = girth(Math.min(y, TOP));
  const p = 2 / HELMET.e[0];
  return [
    HELMET.c[0] + HELMET.r[0] * g * pow(Math.sin(a), p),
    y,
    HELMET.c[2] - HELMET.r[2] * g * pow(Math.cos(a), p),
  ];
};

/** The shell's outward normal at (a, y), and its upward tangent along the surface. */
const frame = (a: number, y: number): [n: Vec3, up: Vec3] => {
  const h = 1e-4;
  const yy = Math.min(y, TOP - 2 * h);
  const da = sub(shellAt(a + h, yy), shellAt(a - h, yy));
  const up = unit(sub(shellAt(a, yy + h), shellAt(a, yy - h)));
  let n = unit(cross(da, up));
  const p = shellAt(a, yy);
  if (n[0] * (p[0] - HELMET.c[0]) + n[2] * (p[2] - HELMET.c[2]) + n[1] * (yy - HELMET.c[1]) < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  return [n, up];
};

const along = (p: Vec3, d: Vec3, k: number): Vec3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

const built = new Map<string, number[]>();

/** The helmet at level of detail `lod` in the head's frame, its shell in `rgb`. */
export const combatHelmet = (rgb: number[], lod: number): number[] => {
  const level = Math.min(Math.max(lod, 0), 2);
  const key = `${level} ${rgb}`;
  const had = built.get(key);
  if (had) {
    return had;
  }
  const D = HELMET_DETAIL[level];
  const turns = Array.from({ length: D.round }, (_, i) => (i / D.round) * 2 * Math.PI);
  const R = (RIM.thick + RIM.out) / 2;
  const mid = (RIM.out - RIM.thick) / 2;
  // The bead: round from the liner's side under the edge to the outside and up onto the shell.
  const beadAt = (a: number, th: number): Spot => {
    const y = edgeAt(a);
    const [n, up] = frame(a, y);
    const c = along(along(shellAt(a, y), n, mid), up, R);
    const d = along(along([0, 0, 0], n, Math.cos(th)), up, Math.sin(th));
    return [along(c, d, R), unit(d)];
  };
  const arcs = Array.from({ length: D.bead + 1 }, (_, k) => Math.PI + (1.5 * Math.PI * k) / D.bead);
  const liner = turns.map((a): Spot => {
    const y = edgeAt(a) + RIM.liner;
    const [n] = frame(a, y);
    return [along(shellAt(a, y), n, -RIM.thick), [-n[0], -n[1], -n[2]]];
  });
  const out: number[] = [];
  if (D.liner) {
    sheet([liner, turns.map(a => beadAt(a, Math.PI))], LINER, -1, out);
  }
  sheet(
    arcs.map(th => turns.map(a => beadAt(a, th))),
    RIM_COLOR,
    -1,
    out,
  );
  // The shell from over the bead up to the crown, its rows closer near the top.
  const rows = Array.from({ length: D.up }, (_, k) =>
    turns.map((a): Spot => {
      const y0 = edgeAt(a) + 2 * R + RIM.step;
      const y = y0 + (TOP - y0) * Math.sin(((k / D.up) * Math.PI) / 2);
      return [shellAt(a, y), frame(a, y)[0]];
    }),
  );
  const crown: Spot = [
    [HELMET.c[0], TOP, HELMET.c[2]],
    [0, 1, 0],
  ];
  const shell = rgb.map(v => v * SHELL_SHADE);
  sheet([turns.map(a => beadAt(a, Math.PI / 2)), ...rows, [crown]], shell, GLOSS, out);
  built.set(key, out);
  return out;
};

/** Appends the combat helmet on the head joint at `at` turned by `q`, its shell in `rgb`. */
export const helmetOn = (out: Out, at: Vec3, q: Quat, rgb: number[], lod: number) => {
  const [r, u, f] = aim([0, 0, -1], [1, 0, 0]);
  place(out, combatHelmet(rgb, lod), at, [turn(q, r), turn(q, u), turn(q, f)], [0, 0, 0], 1);
};
