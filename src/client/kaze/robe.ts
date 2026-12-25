// Kazehime's court robes: the white outer robe on her trunk and arms, crossed collars, her sash, the slate
// robe under it, the six long panels, the hanging sleeves and the ribbons, all torn at their ends.
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { curve } from '../dread/forge';
import { along } from '../shape/vec';
import { by, hang, rows } from './bench';
import type { Bench, Build } from './bench';
import { frameOf, lineOf, steps, weave } from './cloth';
import { ARM, BAND, COLLARS, COLLAR_WAY, DRAPE, RIPPED, SASH } from './data/cloth';
import type { Tear } from './data/cloth';
import { CHAINS, JOINT as J, skirtAt } from './data/joints';
import type { Chain } from './data/joints';
import { BLOOD, NIGHT, RED, SLATE, WHITE } from './data/paint';
import { PANELS, PANEL_AT, SKIRT, TRUNK } from './data/shape';
import { CLOTH, chance, lining, plain, robe } from './paint';

const RAD = TAU / 360;

/** The numbers of `list` (rows whose first is their place) at `x`. */
export const at = <T extends readonly number[]>(list: readonly T[], x: number): T => {
  let i = 0;
  const up = list[1][0] > list[0][0] ? 1 : -1;
  while (i < list.length - 2 && (x - list[i + 1][0]) * up > 0) {
    i++;
  }
  return curve(list, i + clamp((x - list[i][0]) / (list[i + 1][0] - list[i][0]), 0, 1));
};

/** Her trunk's robe, `a` radians from ahead to her right, at the height `y`, `off` it. */
export const trunkAt = (a: number, y: number, off = 0): Vec3 => {
  const [, w, f, b, z] = at(TRUNK, y);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return [s * (w + off), y, z - c * ((c > 0 ? f : b) + off)];
};
const outOf = (p: Vec3): Vec3 => [p[0], 0, p[2] - 0.01];
/** Heights along the trunk's chain: its joints are at 0 and 1. */
const [Y0, Y1, Y2] = CHAINS.trunk.pts.map(p => p[1]);
const vOf = (y: number) => (y < Y1 ? (y - Y0) / (Y1 - Y0) : 1 + (y - Y1) / (Y2 - Y1));
const yOf = (v: number) => (v < 1 ? Y0 + v * (Y1 - Y0) : Y1 + (v - 1) * (Y2 - Y1));

/** The end of a torn cloth across it, its longest shred at `end`, its tears `deep` of `long`. */
export const torn = (b: Bench, t: Tear, end: number, long: number) => {
  const deep = t.deep * long * (b.torn ? RIPPED : 1);
  return (u: number) => {
    const x = u * t.n;
    const i = Math.min(t.n - 1, Math.floor(x));
    const s = Math.abs(2 * (x - i) - 1 + 0.5 * (chance(i, t.seed + 5) - 0.5));
    return end - deep * (0.62 * chance(i, t.seed) ** 1.3 + 0.38 * Math.min(1, s) ** 1.4);
  };
};
/** The columns of a cloth of `n` shreds, `per` a shred. */
const across = (n: number, per: number) => steps(0, 1, n * per);

/** The height a collar crosses at `deg` from ahead: over it, and under her sash, it is the slate robe that shows. */
const collarAt = (deg: number) => {
  const i = COLLAR_WAY.findIndex(([d]) => d <= deg);
  const [[d0, y0], [d1, y1]] = [COLLAR_WAY[Math.max(0, i - 1)], COLLAR_WAY[i]];
  return y0 + ((y1 - y0) * (d0 - deg)) / (d0 - d1 || 1);
};

export const trunk: Build = b => {
  const n = by(b, 10, 18, 30);
  const ys = steps(1.4, 2.39, by(b, 7, 11, 19));
  const white = robe(
    b,
    99,
    2,
    (u, v) => 0.2 + (v < 1.5 ? 0 : 0.25) * Math.sin(u * TAU * 11 + yOf(v) * 9),
  );
  const dark = plain(SLATE.map(v => v * 0.8));
  hang(b, CHAINS.trunk, {
    f: (u, v) => {
      const y = yOf(v);
      const a = u * TAU;
      // Folds that run from the shoulders in to the sash.
      const k = clamp((y - 1.9) / 0.2, 0, 1) * clamp((2.28 - y) / 0.12, 0, 1);
      return trunkAt(a, y, b.q ? 0.006 * k * Math.sin(a * 11 + y * 9) : 0);
    },
    us: steps(0, 1, n),
    vs: [...ys, yOf(0.5)].sort((x, y) => x - y).map(vOf),
    away: outOf,
    dye: (u, v, p) => {
      const deg = Math.min(u, 1 - u) * 360;
      const y = yOf(v);
      return (y < 1.6 || y > collarAt(deg) + 0.012 ? dark : white)(u, v, p);
    },
    layer: CLOTH,
    closed: true,
  });
  collars(b);
};

const collars = (b: Bench) => {
  const list = b.q ? COLLARS : [COLLARS[1]];
  list.forEach(({ out, wide, off }, i) => {
    for (const s of [1, -1]) {
      const lift = off + (s < 0 ? 0.004 : 0);
      const way = (t: number): Vec3 => {
        const [d, y] = curve(COLLAR_WAY, t * (COLLAR_WAY.length - 1));
        return trunkAt(d * RAD * s, y, lift);
      };
      const rgb = [WHITE, RED, SLATE][b.q ? i : 1];
      hang(b, CHAINS.trunk, {
        f: (u, v) => {
          const t = v - 1;
          const p = way(t);
          const d = unit(sub(way(Math.min(1, t + 0.01)), way(Math.max(0, t - 0.01))));
          const n = unit([p[0], 0.25, p[2] - 0.03]);
          const x = cross(d, n).map(k => k * s) as Vec3;
          return along(p, x, out * clamp(0.35 + t * 2.2, 0, 1) + (u * 2 - 1) * wide);
        },
        us: steps(0, 1, by(b, 1, 1, 2)),
        // All of it over the chest's own half of the bend.
        vs: steps(1, 2, by(b, 6, 9, 16)),
        away: p => [p[0], 0.3, p[2] - 0.03],
        dye: plain(rgb),
        layer: CLOTH,
        back: b.q > 1 ? { dye: plain(rgb), thick: 0.006 } : undefined,
      });
    }
  });
};

/** Her sash, its cord, its knot behind. */
export const sash: Build = b => {
  const [y0, y1] = SASH.y;
  const n = by(b, 10, 18, 26);
  const band = (
    lo: number,
    hi: number,
    off: number,
    rgb: readonly number[],
    puff: number,
    m: number,
  ) =>
    hang(b, CHAINS.trunk, {
      f: (u, v) => {
        const t = (yOf(v) - lo) / (hi - lo);
        const edge = Math.min(1, Math.min(t, 1 - t) * 6);
        return trunkAt(u * TAU, yOf(v), off * (0.3 + 0.7 * edge) + puff * Math.sin(Math.PI * t));
      },
      us: steps(0, 1, n),
      vs: [...new Set([...steps(lo, hi, m), ...(lo < yOf(0.5) && hi > yOf(0.5) ? [yOf(0.5)] : [])])]
        .sort((x, y) => x - y)
        .map(vOf),
      away: outOf,
      dye: plain(rgb),
      layer: CLOTH,
      closed: true,
    });
  band(y0, y1, SASH.off, RED, 0.004, by(b, 2, 4, 7));
  if (b.q) {
    band(y0 - 0.012, y0 + 0.03, SASH.off + 0.008, SLATE, 0, 3);
    band(y1 - 0.03, y1 + 0.012, SASH.off + 0.008, SLATE, 0, 3);
  }
  band(SASH.cord - 0.017, SASH.cord + 0.017, SASH.off + 0.008, WHITE, 0.012, by(b, 1, 3, 4));
  // The knot: two loops and a heart, high on her back.
  const out = b.on(J.CHEST);
  for (const s of [1, -1]) {
    weave(
      {
        f: (u, v) => {
          const a = u * TAU;
          const w = 0.03 + 0.085 * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.62) ** 1.2;
          return [
            s * (0.02 + v * 0.235),
            1.8 + 0.05 * v - 0.06 * v * v + Math.sin(a) * w,
            0.205 + 0.05 * v + Math.cos(a) * (0.018 + 0.035 * Math.sin(v * Math.PI)),
          ];
        },
        us: steps(0, 1, by(b, 4, 7, 10)),
        vs: steps(0, 1, by(b, 2, 4, 7)),
        away: p => [0, p[1] - 1.8, p[2] - 0.22],
        dye: plain(RED, (_, v) => 0.5 - 0.5 * v),
        layer: CLOTH,
        closed: true,
      },
      () => out,
    );
  }
  weave(
    {
      f: (u, v) => {
        const [a, t] = [u * TAU, (v - 0.5) * Math.PI];
        return [
          Math.sin(a) * Math.cos(t) * 0.042,
          1.8 + Math.sin(t) * 0.062,
          0.235 - Math.cos(a) * Math.cos(t) * 0.05,
        ];
      },
      us: steps(0, 1, by(b, 5, 8, 12)),
      vs: steps(0, 1, by(b, 3, 4, 7)),
      away: p => [p[0], p[1] - 1.8, p[2] - 0.235],
      dye: plain(BLOOD),
      layer: CLOTH,
      closed: true,
    },
    () => out,
  );
};

/** The robe under: slate, one column that thins into shreds where feet would be. */
export const under: Build = b => {
  const { pts } = CHAINS.under;
  const tear: Tear = { n: by(b, 8, 12, 14), deep: 0.36, seed: 3 };
  const layer = (thin: number, end: number, rgb: readonly number[], seed: number, from = -0.4) =>
    hang(b, CHAINS.under, {
      f: (u, v) => {
        const [, y, z] = v < 0 ? [0, pts[0][1] - v * 0.4, 0] : curve(pts, Math.min(v, 3));
        const a = u * TAU;
        const [, w, f, k] = at(SKIRT, y);
        const s = thin * (1 - 0.42 * clamp((v - 1.2) / 1.8, 0, 1) ** 1.4);
        const fold = b.q ? 0.05 * clamp(v + 0.2, 0, 1) * Math.sin(a * 9 + seed + v) : 0;
        return [
          Math.sin(a) * w * (s + fold),
          y,
          z - Math.cos(a) * (Math.cos(a) > 0 ? f : k) * (s + fold),
        ];
      },
      us: across(tear.n, from > 0 ? by(b, 2, 1, 1) : by(b, 2, 2, 3)),
      vs: rows(from, end, by(b, 2, 4, 6)),
      away: p => [p[0], 0, p[2] - 0.05],
      hem: torn(b, { ...tear, seed }, end, 3),
      dye: plain(rgb, (u, v) => 0.35 - 0.35 * Math.sin(u * TAU * 9 + seed + v) + 0.12 * v),
      layer: CLOTH,
      closed: true,
    });
  layer(0.9, 3, SLATE, 3);
  if (b.q) {
    // A red one shows between its shreds, a dark one closes it from under.
    layer(0.8, 2.8, BLOOD, 11, 1);
    layer(0.6, 2.4, NIGHT, 17, 1);
  }
};

/** The six panels of the outer robe, from under the sash to the floor. */
export const panel =
  (n: number): Build =>
  b => {
    const chain = CHAINS.panels[n];
    const s = n < 3 ? 1 : -1;
    const { deg, half, end } = PANELS[n % 3];
    const heights = [...PANEL_AT, end].map(y => [y]);
    const y = (v: number) => (v < 0 ? PANEL_AT[0] - v * 0.46 : curve(heights, Math.min(v, 3))[0]);
    const tear: Tear = { n: by(b, 4, 5, 6), deep: [0.36, 0.3, 0.3][n % 3], seed: 20 + n * 7 };
    const fold = (u: number, v: number) => Math.sin(u * 19 + n * 2 + v * 0.7);
    hang(b, chain, {
      f: (u, v) => {
        const h = y(v);
        const k = clamp((v + 0.35) / 3.2, 0, 1);
        const wide = half[0] + (half[1] - half[0]) * k;
        const a = deg + (u * 2 - 1) * wide;
        // Its front edge lies over the one before it; its folds deepen to the hem, which the wind draws back.
        const free = clamp((v + 0.38) / 0.45, 0, 1);
        const off = free * (0.012 + 0.018 * (1 - u) + (0.004 + 0.03 * k) * fold(u, v)) - 0.004;
        return skirtAt(a * s, h, off);
      },
      us: across(tear.n, by(b, 2, 3, 4)),
      vs: rows(-0.42, 3, by(b, 2, 4, 6)),
      away: p => [p[0], 0, p[2] - 0.05],
      hem: torn(b, tear, 3, 3),
      dye: (u, v, p) =>
        // The front panels' edges are bordered in red.
        n % 3 === 0 && u < 0.07
          ? RED
          : robe(b, 2.15, n * 3, (x, z) => 0.3 - 0.45 * fold(x, z))(u, v, p),
      layer: CLOTH,
      back: { dye: lining, thick: 0.012, from: by(b, 1.9, 1.7, 1.4) },
    });
  };

const FORE: Vec3 = [0.6, -0.42, -0.68];

/** One arm: its sleeve, wide at the wrist, and the long part that hangs from it. */
const arm = (b: Bench, limb: Chain, drape: Chain, s: number) => {
  const seen = frameOf(lineOf(limb), [0, 1, 0.15]);
  const n = by(b, 6, 11, 18);
  const crease = (u: number, v: number) => Math.sin(v * 11 + Math.sin(u * TAU) * 1.6);
  hang(b, limb, {
    f: (u, v) => {
      const { p, s: up, f } = seen(v);
      const [, w, h] = at(ARM, v);
      const a = u * TAU;
      const k = 1 + (b.q ? 0.05 * crease(u, v) : 0);
      return along(along(p, up, Math.cos(a) * h * k), f, Math.sin(a) * w * k);
    },
    us: steps(0, 1, n),
    vs: rows(-0.42, 1.86, by(b, 2, 4, 6)),
    away: p => {
      const v = p[1] > 1.82 ? 0.5 : 1.5;
      return sub(p, seen(v).p);
    },
    dye: (u, v, p) =>
      v > 1.74 ? RED : robe(b, 99, 5, (x, y) => 0.25 - 0.3 * crease(x, y))(u, v, p),
    layer: CLOTH,
    back: { dye: lining, thick: 0.012, from: 1.4 },
    closed: true,
  });
  const hung = frameOf(lineOf(drape), [FORE[0] * s, FORE[1], FORE[2]]);
  const tear: Tear = { n: by(b, 5, 9, 11), deep: 0.36, seed: 40 + s };
  const fold = (u: number, v: number) => Math.sin(u * TAU * 5 + v * 1.3);
  hang(b, drape, {
    f: (u, v) => {
      const { p, s: side, f } = hung(v);
      const [, w, t] = at(DRAPE, v);
      const a = u * TAU;
      const c = Math.cos(a);
      const k = clamp((v + 0.2) / 1.2, 0, 1);
      return along(
        along(p, side, Math.sign(c) * Math.abs(c) ** 0.8 * w),
        f,
        Math.sin(a) * t + 0.022 * k * fold(u, v),
      );
    },
    us: across(tear.n, by(b, 2, 2, 3)),
    vs: rows(-0.22, 3, by(b, 2, 4, 6)),
    away: p => {
      const v = clamp((1.66 - p[1]) / 0.38, 0, 3);
      return sub(p, hung(v).p);
    },
    hem: torn(b, tear, 3, 3),
    dye: robe(b, 1.95, 9, (u, v) => 0.3 - 0.4 * fold(u, v)),
    layer: CLOTH,
    back: { dye: lining, thick: 0.01, from: 1.4 },
    closed: true,
  });
};
/** The right one (0) or the left, each its own way torn, so that no two shreds match. */
export const sleeve =
  (n: number): Build =>
  b =>
    arm(b, CHAINS.arms[n], CHAINS.sleeves[n], n ? -1 : 1);

/** The two long ribbons that leave her shoulders and stream on the wind. */
export const ribbons: Build = b => {
  CHAINS.ribbons.forEach((chain, n) => {
    const s = n ? -1 : 1;
    const seen = frameOf(lineOf(chain), [0, 1, -0.25]);
    hang(b, chain, {
      f: (u, v) => {
        const { p, s: up, f } = seen(v);
        const [, w] = at(BAND, v);
        const a = 0.5 * Math.sin(v * 1.7 + n) * s;
        const x = (u * 2 - 1) * w;
        return along(
          along(p, up, x * Math.cos(a)),
          f,
          x * Math.sin(a) + 0.018 * Math.sin(v * 4.1 + u * 2 + n),
        );
      },
      us: steps(0, 1, by(b, 2, 2, 4)),
      vs: rows(-0.1, 4, by(b, 2, 6, 8)),
      away: () => [s * 0.4, 0.3, -1],
      // Cut in a swallow's tail, or torn.
      hem: u => 4 - (b.torn ? 0.7 : 0.35) * (1 - Math.abs(u * 2 - 1)) - (b.torn ? 0.5 * u : 0),
      dye: (u, v, p) =>
        plain(Math.abs(u * 2 - 1) > 0.8 && b.q > 1 ? SLATE : RED, () => 0.1 * v)(u, v, p),
      layer: CLOTH,
      back: { dye: plain(BLOOD), thick: 0.004 },
    });
  });
};
