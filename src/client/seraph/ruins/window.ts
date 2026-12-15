// Seraphfall's ruins (docs/SERAPH.md): the windows over the sill, between the piers, nobody's to
// touch. A lancet bay is a pointed arch on its jambs, its tracery (mullions, the lights' own arches,
// an oculus in the head) and the spandrel wall over it; the rose behind the flag is a wall pierced
// by a wheel of tracery. Each bay broke along a jagged line falling from one end to the other:
// nothing over it is drawn, and its edges are scorched (red's) or rimed (blue's), glowing faintly.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { SILL } from '../../../shared/seraph/ruins';
import { TAU } from '../../../shared/physics';
import { grid } from '../../shape/grid';
import { tube } from '../../shape/sweep';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { rnd } from '../mesh';
import { HEART_GLOW } from '../data';
import { STONY } from '../matter';
import { ARCH_REACH, BAR, JAG, POINT, RIB, ROSE, SPANDREL, type Bay } from './data';
import { glow, normal, PLANE, stone, type Frame } from './frame';

/** The broken line over bay `b` (`id` its own teeth): the height its stone stands to at `s`. */
export const brokenLine = (b: Bay, id: number) => {
  const [s0, s1] = b.at;
  const [amp, step] = JAG;
  return (s: number) => {
    const t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
    const u = (s - s0) / step;
    const k = Math.floor(u);
    const tooth = (i: number) => amp * (rnd(id * 31 + i, 41) - 0.5);
    return SILL + lerp(b.brk[0], b.brk[1], t) + lerp(tooth(k), tooth(k + 1), u - k);
  };
};

/** Where the teeth of the broken line fall over `[s0, s1]`: the columns a panel is cut along. */
const teeth = (s0: number, s1: number) => {
  const n = Math.max(2, Math.round((s1 - s0) / JAG[1]));
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n);
};

/**
 * Which points of `path` still stand: those under the broken line `line`; of an open bar (`held`)
 * only what stands on one of its ends, and once it broke, no more than `reach` of it from each end
 * (an arch's springer does not hang far past its jamb).
 */
const standing = (
  path: number[][],
  half: number[],
  line: (s: number) => number,
  held: boolean,
  reach: number,
) => {
  const keep = path.map(([s, y]) => y + half[1] < line(s));
  const a = keep.indexOf(false);
  if (!held || a < 0) {
    return keep;
  }
  const b = keep.lastIndexOf(false);
  const n = path.length - 1;
  return keep.map((k, i) => k && (i < Math.min(a, reach * n) || i > Math.max(b, (1 - reach) * n)));
};

/**
 * A run of `path` (local points) as a bar of stone, `half` its half-depth and half-width, cut where
 * the broken line `line` passes under it: each piece that stands is a tube capped at a broken end.
 * An open bar (`held`) keeps only what still stands on one of its ends.
 */
const bar = (
  o: number[],
  f: Frame,
  path: number[][],
  half: number[],
  line: (s: number) => number,
  red: boolean,
  sides = 6,
  held = true,
  reach = 1,
) => {
  const keep = standing(path, half, line, held, reach);
  let i = 0;
  while (i < path.length) {
    if (!keep[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < path.length && keep[j + 1]) {
      j++;
    }
    if (j > i) {
      const run = path.slice(i, j + 1);
      const end = j < path.length - 1;
      const start = i > 0;
      // A broken end: a short rough cone closing the bar.
      const pts = run.map(([s, y, d]) => f.at(s, y, d));
      const cap = (a: Vec3, b: Vec3, k: number): Vec3 => [
        a[0] + (a[0] - b[0]) * k,
        a[1] + (a[1] - b[1]) * k,
        a[2] + (a[2] - b[2]) * k,
      ];
      const n = pts.length;
      const all = [
        ...(start ? [cap(pts[0], pts[1], 0.35)] : []),
        ...pts,
        ...(end ? [cap(pts[n - 1], pts[n - 2], 0.35)] : []),
      ];
      const last = all.length - 1;
      // The local point under each ring, for how near the broken line it stands.
      const loc = [...(start ? [run[0]] : []), ...run, ...(end ? [run[run.length - 1]] : [])];
      tube(
        o,
        all,
        k => {
          const tip = (start && k == 0) || (end && k == last);
          const r = tip ? 0.45 + 0.3 * rnd(k + i, 7) : 1;
          return [half[0] * r, half[1] * r];
        },
        sides,
        (p, k) => stone(p, [0, 0.4, 0], red, ease(1 - (line(loc[k][0]) - p[1]) / 0.7)),
        f.dir(0, 0, 1),
      );
    }
    i = j + 1;
  }
};

/** A pointed arch from `sa` to `sb` springing at `ys`: its points, and its height at `s`. */
const pointed = (sa: number, sb: number, ys: number, n: number) => {
  const w = sb - sa;
  const r = POINT * w;
  const mid = (sa + sb) / 2;
  const top = Math.acos((r - w / 2) / r);
  const pts: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (top * i) / n;
    pts.push([sa + r - r * Math.cos(a), ys + r * Math.sin(a)]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const a = (top * i) / n;
    pts.push([sb - r + r * Math.cos(a), ys + r * Math.sin(a)]);
  }
  const height = (s: number) => {
    if (s <= sa || s >= sb) {
      return ys;
    }
    const c = s < mid ? sa + r : sb - r;
    return ys + Math.sqrt(Math.max(0, r * r - (s - c) * (s - c)));
  };
  return { pts, height, apex: ys + r * Math.sin(top) };
};

/**
 * A wall between `bottom` and `top` (heights along s at `cols`), `d0` to `d1` deep: its two faces
 * and its broken top, glowing faintly along its inner edge. Where `top` is under `bottom` there is none.
 */
const panel = (
  o: number[],
  f: Frame,
  cols: number[],
  bottom: (s: number) => number,
  top: (s: number) => number,
  [d0, d1]: number[],
  red: boolean,
) => {
  const lo = cols.map(bottom);
  const hi = cols.map((s, i) => Math.max(lo[i], top(s)));
  const n = cols.length - 1;
  for (const [d, way] of [
    [d0, -1],
    [d1, 1],
  ]) {
    grid(o, n, 1, (i, j) => {
      const y = j ? hi[i] : lo[i];
      const p = f.at(cols[i], y, d);
      const m = normal(f, 0, 0, way);
      return [p, m, stone(p, m, red, ease(1 - (hi[i] - y) / 1))];
    }, STONY);
  }
  // The broken top: across the wall from face to face, leaning with the teeth.
  grid(o, n, 1, (i, j) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(n, i + 1);
    const slope = (hi[b] - hi[a]) / (cols[b] - cols[a]);
    // Folded to nothing where no wall stands.
    const p = f.at(cols[i], hi[i], j && hi[i] > lo[i] + 0.01 ? d1 : d0);
    const m = normal(f, -slope, 1, 0);
    return [p, m, stone(p, m, red, 1)];
  }, STONY);
  // The glow along its inner edge, a hair under the top and in front of the face.
  grid(
    o,
    n,
    1,
    (i, j) => {
      // Folded to nothing where no wall stands.
      const on = hi[i] > lo[i] + 0.1;
      const y = hi[i] - (j || !on ? 0 : 0.05);
      const p = f.at(cols[i], y, d0 - 0.01);
      return [p, normal(f, 0, 0, -1), glow(red, on ? 0.5 : 0)];
    },
    HEART_GLOW,
  );
};

/** A circle of `r` round (`s`, `y`) in the plane, `n` points, closed by repeating the first. */
const circle = (s: number, y: number, r: number, n: number, from = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (TAU * i) / n;
    return [s + r * Math.cos(a), y + r * Math.sin(a), PLANE];
  });

/** A lancet bay: its arch on its jambs, its tracery and the spandrel over it, broken along `line`. */
const lancet = (o: number[], f: Frame, b: Bay, line: (s: number) => number, red: boolean) => {
  const [s0, s1] = b.at;
  const ys = SILL + b.spring!;
  const [sa, sb] = [s0 + RIB[1], s1 - RIB[1]];
  const main = pointed(sa, sb, ys, 6);
  // The arch rib, down its jambs to the sill.
  const jamb = (s: number) => [0.7, 0.35].map(k => [s, lerp(SILL, ys, k)]);
  const rib = [[sa, SILL], ...jamb(sa).reverse(), ...main.pts, ...jamb(sb), [sb, SILL]].map(
    ([s, y]) => [s, y, PLANE],
  );
  bar(o, f, rib, RIB, line, red, 6, true, ARCH_REACH);
  // The spandrel over the arch, up to the broken line, only over what stands of the arch.
  const kept = standing(rib, RIB, line, true, ARCH_REACH);
  const half = rib.length >> 1;
  const sL = Math.max(sa, ...rib.slice(0, half).filter((_, i) => kept[i]).map(p => p[0]));
  const sR = Math.min(sb, ...rib.slice(half).filter((_, i) => kept[half + i]).map(p => p[0]));
  panel(
    o,
    f,
    teeth(s0, s1),
    s => main.height(Math.max(sa, Math.min(sb, s))) + RIB[1],
    s => (s > sL + 0.1 && s < sR - 0.1 ? -1 : line(s)),
    [PLANE - SPANDREL, PLANE + SPANDREL],
    red,
  );
  // The tracery: the mullions, each light's own arch, and an oculus in the head.
  const lights = b.lights ?? 2;
  const w = (sb - sa) / lights;
  let subTop = ys;
  for (let k = 0; k < lights; k++) {
    const [la, lb] = [sa + w * k, sa + w * (k + 1)];
    if (k > 0) {
      bar(
        o,
        f,
        [0, 0.5, 1].map(t => [la, lerp(SILL, ys, t), PLANE]),
        BAR,
        line,
        red,
        5,
      );
    }
    const sub = pointed(la, lb, ys, 5);
    subTop = sub.apex;
    bar(
      o,
      f,
      sub.pts.map(([s, y]) => [s, y, PLANE]),
      BAR,
      line,
      red,
      5,
      true,
      ARCH_REACH,
    );
  }
  const room = main.height((sa + sb) / 2 - w * 0.3) - subTop;
  const r = Math.min(w * 0.42, room * 0.42);
  if (r > 0.3) {
    bar(o, f, circle((sa + sb) / 2, subTop + r + 0.15, r, 14), BAR, line, red, 5, false);
  }
};

/** A stub of wall where a run breaks off: from the sill to the broken line. */
const stub = (o: number[], f: Frame, b: Bay, line: (s: number) => number, red: boolean) =>
  panel(o, f, teeth(b.at[0], b.at[1]), () => SILL, line, [0.12, 1.68], red);

/** The rose: a wall pierced by a wheel of tracery, broken along `line` (a third of it is gone). */
const rose = (o: number[], f: Frame, b: Bay, line: (s: number) => number, red: boolean) => {
  const [s0, s1] = b.at;
  const sc = (s0 + s1) / 2;
  const yc = SILL + ROSE.y;
  const R = ROSE.r;
  const n = 48;
  // Each ray from the middle: where the wall ends, at the bay's edge, the sill or the broken line.
  const outer = Array.from({ length: n + 1 }, (_, i) => {
    const a = (TAU * i) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let r = Math.min(
      c > 1e-6 ? (s1 - sc) / c : c < -1e-6 ? (s0 - sc) / c : 99,
      s < -1e-6 ? (SILL - yc) / s : 99,
    );
    for (let q = R; q < r; q += 0.08) {
      if (yc + q * s > line(sc + q * c)) {
        r = q;
        break;
      }
    }
    return Math.max(R, r);
  });
  const ray = (i: number, r: number, d: number): Vec3 => {
    const a = (TAU * i) / n;
    return f.at(sc + r * Math.cos(a), yc + r * Math.sin(a), d);
  };
  const [d0, d1] = [PLANE - SPANDREL - 0.15, PLANE + SPANDREL + 0.15];
  for (const [d, way] of [
    [d0, -1],
    [d1, 1],
  ]) {
    grid(o, n, 2, (i, j) => {
      const r = lerp(R, outer[i], j / 2);
      const p = ray(i, r, d);
      const m = normal(f, 0, 0, way);
      return [p, m, stone(p, m, red, ease(1 - (outer[i] - r) / 1.1))];
    }, STONY);
  }
  // The pierced hole's reveal, and the broken edge, both across the wall.
  for (const [k, sign] of [
    [0, -1],
    [1, 1],
  ]) {
    grid(o, n, 1, (i, j) => {
      // Where the wall is gone down to the hole, the strip folds to nothing.
      const open = outer[i] > R + 0.05;
      const p = ray(i, k ? outer[i] : R, j && open ? d1 : d0);
      const a = (TAU * i) / n;
      const m = unit(f.dir(sign * Math.cos(a), sign * Math.sin(a), 0));
      return [p, m, stone(p, m, red, k ? 1 : 0.2)];
    }, STONY);
  }
  // Its glow along the broken edge's inner rim.
  grid(
    o,
    n,
    1,
    (i, j) => {
      const broke = outer[i] > R + 0.05 && yc + outer[i] * Math.sin((TAU * i) / n) > SILL + 1.5;
      const r = outer[i] - (j || !broke ? 0 : 0.06);
      return [ray(i, r, d0 - 0.01), normal(f, 0, 0, -1), glow(red, broke ? 0.45 : 0)];
    },
    HEART_GLOW,
  );
  // The tracery: its ring, its hub, its spokes and a foil between each two.
  const cut = (s: number) => line(s) - 0.12;
  bar(o, f, circle(sc, yc, R - 0.15, 32), [0.42, 0.2], cut, red, 6, false);
  bar(o, f, circle(sc, yc, ROSE.hub, 12), BAR, cut, red, 5, false);
  for (let k = 0; k < ROSE.spokes; k++) {
    const a = (TAU * k) / ROSE.spokes;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    bar(
      o,
      f,
      [ROSE.hub, (ROSE.hub + R) / 2, R - 0.25].map(r => [sc + r * c, yc + r * s, PLANE]),
      BAR,
      cut,
      red,
      5,
    );
    const m = a + Math.PI / ROSE.spokes;
    const [fr, fs] = ROSE.foil;
    bar(o, f, circle(sc + fr * Math.cos(m), yc + fr * Math.sin(m), fs, 10), BAR, cut, red, 4, false);
  }
};

/** Bay `b` of red's wall frame `f` (`id` its teeth). */
export const bay = (o: number[], f: Frame, b: Bay, id: number, red: boolean) => {
  const line = brokenLine(b, id);
  if (b.kind == 'rose') {
    rose(o, f, b, line, red);
  } else if (b.kind == 'stub') {
    stub(o, f, b, line, red);
  } else {
    lancet(o, f, b, line, red);
  }
};
