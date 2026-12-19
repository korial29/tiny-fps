// The combat helmet's lower pieces (the user's redesign, 2026-12-19): one deep ear guard from the
// nape round to just in front of each ear, standing well out of the head, a round ear cup with a
// dark grille on each side, and the cheek frame, a strap down from each guard's front along the
// jaw to a cup under and in front of the chin. The face stays open between them.
import { aim, cross, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { loft } from '../../helmet/maths';
import { lathe } from '../../shape/lathe';
import type { Lod } from '../../shape/cache';
import { ease, span } from '../../shape/ease';
import { pow } from '../../shape/vec';
import { CHEEK, CUP, GRILLE, GUARD, GUARD_COLOR, HELMET_DETAIL } from './data';
import { along, fold, frame, off } from './shell';

type Detail = (typeof HELMET_DETAIL)[number];

const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** The guard's foot at the turn `a`: at the jaw's level round the ears, higher at the nape. */
const footAt = (a: number) =>
  GUARD.foot + (GUARD.nape - GUARD.foot) * ease(span(fold(a), 2, Math.PI));

/** How far out of the dome's surface the guard's middle is at the turn `a` and height y: less at the nape, bulged at its middle, its foot tucked in. */
const guardOut = (a: number, y: number) => {
  const h = span(GUARD.top - y, 0, GUARD.top - footAt(a));
  const back = span(fold(a), GUARD.front, Math.PI) ** 2;
  const tuck = GUARD.tuck + GUARD.napeTuck * back;
  return GUARD.out - GUARD.back * back + GUARD.bulge * Math.sin(Math.PI * h) - tuck * h ** 2;
};

/** The guard's turn at s (0 to 1): from the right front edge round the back to the left one. */
const guardTurn = (s: number) => GUARD.front + s * (2 * Math.PI - 2 * GUARD.front);

/** A point of the guard: t round its section (a rounded box), s along it. */
const guardAt = (t: number, s: number): Vec3 => {
  const th = 2 * Math.PI * t;
  const a = guardTurn(s);
  const foot = footAt(a);
  const y = (GUARD.top + foot) / 2 + ((GUARD.top - foot) / 2) * pow(Math.sin(th), 2 / GUARD.e);
  return off(a, y, guardOut(a, y) + GUARD.half * pow(Math.cos(th), 2 / GUARD.e));
};

/** The ear cup on the guard's side `side` (1 right, -1 left): a raised ring round a dark grille. */
const cup = (out: number[], side: number, lod: Lod) => {
  const a = side * CUP.turn;
  const at = off(a, CUP.y, guardOut(a, CUP.y) + GUARD.half - 0.002);
  const axes = aim(frame(a, CUP.y)[0], [0, 1, 0]);
  const { r, out: o, grille } = CUP;
  const body: [number, number][] = [
    [r, 0],
    [r, o * 0.6],
    [r - 0.003, o + 0.002],
    [grille + 0.003, o + 0.002],
    [grille, o],
  ];
  lathe(out, body, lod, at, GUARD_COLOR, -1, axes, 1, 2 * lod);
  lathe(
    out,
    [
      [grille, o],
      [0, o],
    ],
    lod,
    at,
    GRILLE,
    -1,
    axes,
    1,
    2 * lod,
  );
};

/** The cheek frame's middle line at s (0 the right guard, 1 the left), its upright beside the cheek then round under the chin. */
const strapPath = (s: number): Vec3 => {
  const u = 2 * s - 1;
  const side = u < 0 ? 1 : -1;
  const w = Math.abs(u);
  const a = side * (GUARD.front + 0.05);
  const [ax, , az] = off(a, CHEEK.from, guardOut(a, CHEEK.from));
  const phi = (Math.PI / 2) * w ** 1.3;
  const y = CHEEK.chin + (CHEEK.from - CHEEK.chin) * ease(span(w, 0.25, 1));
  const x = ax * Math.sin(phi) * (1 - (1 - CHEEK.wide / Math.abs(ax)) * (1 - span(w, 0, 0.6)));
  return [x, y, az - (az + CHEEK.ahead) * Math.cos(phi)];
};

/** A point of the cheek frame: t round its strap's section (a flat rounded box), s along it. */
const strapAt = (t: number, s: number): Vec3 => {
  const h = 1e-3;
  const p = strapPath(s);
  const T = unit(sub(strapPath(Math.min(s + h, 1)), strapPath(Math.max(s - h, 0))));
  const R = unit([p[0], 0, p[2] + 0.02]);
  const B = unit(cross(T, R));
  const w = Math.abs(2 * s - 1);
  const half = CHEEK.cup + (CHEEK.half - CHEEK.cup) * ease(span(w, 0.15, 0.45));
  const th = 2 * Math.PI * t;
  return along(along(p, R, CHEEK.thick * pow(Math.cos(th), 0.5)), B, half * pow(Math.sin(th), 0.5));
};

/** Appends the ear guards, their cups (not far off) and the cheek frame at the detail `D`. */
export const guards = (out: number[], D: Detail) => {
  const mid = (s: number) =>
    off(guardTurn(s), (GUARD.top + GUARD.foot) / 2, GUARD.out - GUARD.back);
  loft(guardAt, mid, D.section, steps(D.along), [mid(0), mid(1)], GUARD_COLOR, out);
  if (D.fine) {
    const lod = HELMET_DETAIL.indexOf(D) as Lod;
    cup(out, 1, lod);
    cup(out, -1, lod);
  }
  const ends: [Vec3, Vec3] = [strapPath(0), strapPath(1)];
  loft(strapAt, strapPath, D.strapSection, steps(2 * D.strap), ends, GUARD_COLOR, out);
};
