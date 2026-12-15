// Seraphfall's ruins (docs/SERAPH.md): the walls a runner touches and the piers over them. A wall's
// inner face is ashlar within SKIN of its box (a plinth course, then courses a little convex with a
// sunk joint between), the piers' clustered shafts running down it proud by under SKIN; the rest
// of the wall is a block with bevelled edges. A pier over the sill is free: a core broken at its
// top, its shafts broken at their own heights, a capital's band at the springing and, off the side
// walls, a flying buttress's stub reaching out over the void.
import type { Vec3 } from '../../mesh';
import { FOOT, PIERS, SILL, THICK, type Wall } from '../../../shared/seraph/ruins';
import { LEVEL } from '../../../shared/seraph/frame';
import { grid } from '../../shape/grid';
import { tube } from '../../shape/sweep';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { ball, rbox, rnd } from '../mesh';
import { ARCADE, BAYS, CAPITAL, COURSE, FACE_STEP, FLYER, FLYER_BREAK, PIER_BREAK, PLINTH } from './data';
import { RUBBLE, SHAFT_BREAK, SHAFTS, STRING } from './data';
import { normal, stone, type Frame } from './frame';

/** The face's depth at height `y`: the plinth proud, each course swelling, a joint sunk between two. */
const depth = (y: number): [d: number, slope: number] => {
  const top = FOOT + PLINTH.h;
  if (y < top) {
    return [-PLINTH.out, 0];
  }
  if (y < top + PLINTH.chamfer) {
    return [-PLINTH.out * (1 - (y - top) / PLINTH.chamfer), PLINTH.out / PLINTH.chamfer];
  }
  const u = (y - top - PLINTH.chamfer) / COURSE.h;
  const t = u - Math.floor(u);
  // 0 at a joint, 1 at a course's middle.
  const c = Math.sin(Math.PI * t);
  const d = COURSE.joint - (COURSE.joint + COURSE.swell) * c;
  const slope = (-(COURSE.joint + COURSE.swell) * Math.PI * Math.cos(Math.PI * t)) / COURSE.h;
  return [d, slope];
};

/** The heights the face's rows stand at: the plinth's edges, then each joint and each course's middle. */
const rows = () => {
  const top = FOOT + PLINTH.h;
  const out = [FOOT - 0.15, top, top + PLINTH.chamfer];
  for (let y = top + PLINTH.chamfer + COURSE.h / 2; y < SILL - 0.05; y += COURSE.h / 2) {
    out.push(y);
  }
  out.push(SILL);
  return out;
};

/** The wall's run from `s0` to `s1` on frame `f` (wall `w`): its ashlar face, its blind arcade, its string course and the block behind it. */
export const run = (o: number[], f: Frame, w: Wall, s0: number, s1: number, red: boolean) => {
  const ys = rows();
  const n = Math.max(2, Math.round((s1 - s0) / FACE_STEP));
  grid(o, n, ys.length - 1, (i, j) => {
    const s = lerp(s0, s1, i / n);
    const y = ys[j];
    // The face turns back at its ends and along the sill: a bevel onto the block behind.
    const end = i == 0 || i == n ? 1 : 0;
    const sill = j == ys.length - 1 ? 1 : 0;
    const [d, slope] = depth(y);
    const dd = Math.max(d, 0.1 * Math.max(end, sill));
    const p = f.at(s + (i == 0 ? 0.04 : i == n ? -0.04 : 0), y, dd);
    const m = normal(f, (i == 0 ? -0.6 : i == n ? 0.6 : 0) * end, slope + 0.8 * sill, -1);
    const k = 0.92 + 0.08 * rnd(Math.floor((y - FOOT) / COURSE.h) * 7 + Math.floor(s / 1.1), 3);
    const c = stone(p, m, red, 0).map(v => v * k * (d > COURSE.joint * 0.5 ? 0.82 : 1));
    return [p, m, c];
  });
  arcade(o, f, w, s0, s1, red);
  // The string course under the sill, along the whole run.
  const yc = SILL - STRING.under;
  tube(
    o,
    [f.at(s0 + 0.05, yc, 0), f.at(s1 - 0.05, yc, 0)],
    () => [STRING.r, STRING.r],
    6,
    p => stone(p, [0, 0.6, 0], red, 0),
    f.dir(0, 0, 1),
  );
  const [lo, hi] = f.box(s0, FOOT - 0.3, 0.08, s1, SILL, THICK);
  rbox(o, lo, hi, {
    r: 0.1,
    n: 1,
    paint: (p, edge, d) => stone(p, d, red, 0.3 * edge * ease((p[1] - SILL + 0.5) / 0.5)),
  });
};

/**
 * The blind arcade on a run's face between its piers: little pointed arches on shafts, proud of the
 * face by their radius, from the plinth to under the string course.
 */
const arcade = (o: number[], f: Frame, w: Wall, s0: number, s1: number, red: boolean) => {
  const { r } = ARCADE;
  // The stretches of face clear of the piers' shafts.
  const cuts = PIERS.filter(p => p.wall == w && p.at[1] > s0 && p.at[0] < s1)
    .map(p => [p.at[0] - 0.15, p.at[1] + 0.15])
    .sort((a, b) => a[0] - b[0]);
  const spans: number[][] = [];
  let at = s0 + 0.3;
  for (const [a, b] of cuts) {
    if (a > at + 0.8) {
      spans.push([at, a]);
    }
    at = Math.max(at, b);
  }
  if (s1 - 0.3 > at + 0.8) {
    spans.push([at, s1 - 0.3]);
  }
  const ys = FOOT + PLINTH.h + PLINTH.chamfer;
  const yb = FOOT + ARCADE.spring;
  const paint = (p: Vec3) => stone(p, [0, 0.4, 0], red, 0);
  for (const [a, b] of spans) {
    const n = Math.max(1, Math.round((b - a) / ARCADE.w));
    const u = (b - a) / n;
    for (let i = 0; i <= n; i++) {
      const s = a + u * i;
      tube(o, [f.at(s, ys, 0), f.at(s, yb, 0)], () => [r, r], 4, paint, f.dir(0, 0, 1));
    }
    for (let i = 0; i < n; i++) {
      // Its arch: two arcs meeting in a point, a radius 0.6 of the span.
      const [sa, sb] = [a + u * i, a + u * (i + 1)];
      const rr = 0.6 * u;
      const top = Math.acos((rr - u / 2) / rr);
      const pts: Vec3[] = [];
      for (let k = 0; k <= 2; k++) {
        const t = (top * k) / 2;
        pts.push(f.at(sa + rr - rr * Math.cos(t), yb + rr * Math.sin(t), 0));
      }
      for (let k = 1; k >= 0; k--) {
        const t = (top * k) / 2;
        pts.push(f.at(sb - rr + rr * Math.cos(t), yb + rr * Math.sin(t), 0));
      }
      tube(o, pts, () => [r, r], 4, paint, f.dir(0, 0, 1));
    }
  }
};

/** A shaft up the face from the foot to `top`, `r` round, proud by `out`, at `s` along it. */
const shaft = (
  o: number[],
  f: Frame,
  s: number,
  [r, out]: number[],
  top: number,
  red: boolean,
  id: number,
) => {
  // Proud by `out` down the face a runner touches; over the sill, out of reach, by more than half.
  const d = r - out;
  const free = -0.35 * r;
  top = Math.max(top, SILL + 0.6);
  const path: Vec3[] = [f.at(s, FOOT - 0.1, d), f.at(s, SILL - STRING.under, d)];
  const n = 4;
  for (let i = 0; i < 3; i++) {
    path.push(f.at(s, lerp(SILL + 0.06, top, i / 2), free));
  }
  // The broken top: a rough cone a little over it.
  path.push(f.at(s + 0.4 * r * (rnd(id, 5) - 0.5), top + 0.25 * r, free));
  tube(
    o,
    path,
    k => (k == n + 1 ? [0, 0] : [r, r]),
    6,
    p => stone(p, [0, 0.3, 0], red, ease(1 - (top - p[1]) / 0.9)),
    f.dir(0, 0, 1),
  );
};

/**
 * A pier from `s0` to `s1` on frame `f`, its box's top `top`: its shafts down the face to the foot,
 * its core over the sill broken under its top, the capital's band, and on a side wall the stub of a
 * flying buttress. `id` gives it its own breaks.
 */
export const pier = (
  o: number[],
  f: Frame,
  s0: number,
  s1: number,
  top: number,
  side: boolean,
  red: boolean,
  id: number,
) => {
  const mid = (s0 + s1) / 2;
  // The core: over the sill, its top broken lower at one corner than the other.
  const [lo, hi] = f.box(s0, SILL - 0.06, 0.06, s1, top, THICK);
  const drop = (q: Vec3) => {
    const u = (q[0] * 1.7 + q[2] * 2.3) % 1;
    return PIER_BREAK * (0.35 + 0.65 * rnd(id * 13 + Math.round(u * 5), 9)) * (0.5 + 0.5 * u);
  };
  rbox(o, lo, hi, {
    r: 0.18,
    n: 1,
    seg: [2, 1, 2],
    warp: q => (q[1] > top - 0.15 ? [q[0], q[1] - drop(q), q[2]] : q),
    paint: (p, _edge, d) => stone(p, d, red, ease(1 - (top - PIER_BREAK - p[1]) / 1.2)),
  });
  // The shafts, each broken at its own height.
  SHAFTS.forEach(([r, out, at], k) => {
    const brk = top + lerp(SHAFT_BREAK[0], SHAFT_BREAK[1], rnd(id * 5 + k, 2));
    shaft(o, f, mid + at, [r, out], brk, red, id * 5 + k);
  });
  // The capital's band where the windows' arches spring beside it.
  const spring = BAYS.find(b => Math.abs(b.at[0] - s1) < 0.01 || Math.abs(b.at[1] - s0) < 0.01)
    ?.spring;
  if (spring && SILL + spring + CAPITAL[0] < top - PIER_BREAK) {
    const y = SILL + spring;
    const [a, b] = f.box(
      s0 - CAPITAL[1],
      y - CAPITAL[0],
      -CAPITAL[1] - 0.2,
      s1 + CAPITAL[1],
      y,
      THICK - 0.3,
    );
    rbox(o, a, b, { r: 0.08, n: 1, paint: (p, _e, d) => stone(p, d, red, 0) });
  }
  if (side) {
    flyer(o, f, mid, top, red, id);
  }
};

/** A flying buttress's stub off a side pier: an arch reaching out and down, broken mid-air. */
const flyer = (o: number[], f: Frame, s: number, top: number, red: boolean, id: number) => {
  const end = FLYER_BREAK[id % FLYER_BREAK.length];
  const y0 = top - FLYER.under;
  const n = 7;
  const path: Vec3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (end * i) / n;
    // A quarter of an ellipse: level off the pier, falling ever faster outward.
    path.push(f.at(s, y0 - FLYER.drop * (1 - Math.sqrt(1 - t * t)), THICK - 0.3 + FLYER.out * t));
  }
  const last = path[n];
  path.push([last[0], last[1] - 0.1, last[2]]);
  tube(
    o,
    path,
    k => (k == n + 1 ? [0.15, 0.1] : FLYER.half),
    6,
    (p, k) => stone(p, [0, 0.5, 0], red, k >= n - 1 ? 1 : 0),
    [0, 1, 0],
  );
};

/** The rubble at the foot of wall `w` from `s0` to `s1`: stones lying against the face, low. */
export const rubble = (
  o: number[],
  f: Frame,
  w: string,
  s0: number,
  s1: number,
  red: boolean,
) => {
  RUBBLE.forEach(([wall, s, size], k) => {
    if (wall != w || s < s0 || s > s1) {
      return;
    }
    const a = rnd(k, 21) * Math.PI;
    const h = 0.45 * size;
    // Against the back's face; off the sides' by more, where the perch's own height covers them.
    const c = f.at(s, LEVEL.perch + h * 0.75, w == 'back' ? -0.42 + size * 0.5 : -0.62);
    ball(
      o,
      c,
      [size, h, size * 0.7],
      4,
      (p, m) => stone(p, m, red, 0.2),
      [
        [Math.cos(a), 0.15 * rnd(k, 4), Math.sin(a)],
        [0, 1, 0],
        [-Math.sin(a), 0, Math.cos(a)],
      ],
    );
  });
};

/** A fallen block from `lo` to `hi`: squared stone, chipped at its edges. */
export const block = (o: number[], lo: Vec3, hi: Vec3, red: boolean) =>
  rbox(o, lo, hi, {
    r: 0.12,
    n: 2,
    paint: (p, edge, d) => stone(p, d, red, 0.4 * edge),
  });
