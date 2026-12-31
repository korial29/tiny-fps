import { CARD_BASE, CARD_STEP } from '../mesh';
import type { Vec3 } from '../mesh';
import { TOP, scalp } from '../skin/head';
import { SHELLS, looseAt, ridgeAt } from './shells';
import { clamp } from './maths';
import { STYLE, LOWEST } from './constants';
import { sheet } from './sheet';
import type { V } from './sheet';
import {
  BRAID_AT,
  BRAID_BEND,
  BRAID_BOW,
  BRAID_DROP,
  BRAID_IN,
  BRAID_KNOTS,
  BRAID_KNOTS_FAR,
  BRAID_LIGHT,
  BRAID_OUT,
  BRAID_PLAIT,
  BRAID_R,
  BRAID_THIN,
  BRAID_WIDE,
  BUN_ARC,
  BUN_AT,
  BUN_BACK,
  BUN_FROM,
  BUN_LIFT,
  BUN_LIGHT,
  BUN_R,
  BUN_SWING,
  BUN_WIDE,
  CROWN_AHEAD,
  CROWN_IN,
  CROWN_LIGHT,
  CROWN_UP,
  DENSE_COLS,
  DENSE_ROWS,
  FALL,
  FAR_COLS,
  FAR_ROWS,
  FINE_COLS,
  FINE_ROWS,
  LOCK_SIDES,
  LOCK_SIDES_FAR,
  LOWEST_CLEAR,
  MIDDLE,
  PONYTAIL,
  PONYTAIL_AT,
  PONYTAIL_LIGHT,
  PONYTAIL_WIDE,
  RELIEF,
  RELIEF_GROW,
  RELIEF_ROOT,
  RIDGE_MEAN,
  RIDGE_SHARP,
  SHEEN,
  SHEEN_AT,
  SHEEN_FALL,
  SHEEN_RIDGE,
  SHEEN_RIDGE_K,
  SHEEN_TOP,
  SHEEN_W,
  STRANDS,
  STRAND_CURL,
  STRAND_IN,
  STRAND_LIGHT,
  STRAND_OFF,
  STRAND_POINTS,
  STRAND_POINTS_FAR,
  STRAND_ROOT,
  STRAND_SIDES,
  STRAND_SIDES_FAR,
  STRAND_TIP,
  STRAND_WAVE,
  STRAND_WAVER,
  STRAND_WAVES,
  STRAND_WIDE,
  SWING,
  SWING_FROM,
  SWING_OVER,
  SWING_ROOT,
  SWING_SHARP,
  TIP_CUT,
  TOP_IN,
  TUCK_DROP,
  TUCK_LIGHT,
  TUCK_OFF,
} from './data';

/**
 * A lock of hair along `path` ([x, y, z, radius]), `wide` times wider across than deep, its ends
 * closed, of `sides` sides: it sways from nothing at its root to all at its tip. `plait` > 0 knots
 * it like a braid.
 */
const lock = (
  out: V[],
  path: number[][],
  sides: number,
  wide: number,
  light: number,
  plait = 0,
) => {
  LAID?.push({ path, wide, plait, light });
  const rows = path.map((p, k) => {
    const [a, b] = [path[Math.max(k - 1, 0)], path[Math.min(k + 1, path.length - 1)]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    // Across is x; the other axis of the section is square to the path in the y, z plane.
    const up = [0, -d[2] / l, d[1] / l];
    const t = k / (path.length - 1);
    const knot = plait ? 1 + plait * Math.abs(Math.sin(t * Math.PI * 4)) : 1;
    return Array.from({ length: sides }, (_, i) => {
      const th = (2 * Math.PI * i) / sides;
      const [cx, cy] = [Math.cos(th) * p[3] * wide * knot, Math.sin(th) * p[3] * knot];
      const side = plait ? 0.004 * Math.sin(t * Math.PI * 8) : 0;
      return [
        p[0] + cx + side,
        p[1] + up[1] * cy,
        p[2] + up[2] * cy,
        0,
        0,
        0,
        light * (0.86 + 0.14 * Math.sin(th * 3 + t * 9)) * (plait ? 0.8 + 0.2 * knot : 1),
        t,
      ];
    });
  });
  const mid = (k: number) => path[k].slice(0, 3) as Vec3;
  // Each ring's normals away from its own middle: a lock bends.
  rows.forEach((row, k) => {
    const m = mid(k);
    row.forEach(v => {
      const o = [v[0] - m[0], v[1] - m[1], v[2] - m[2]];
      const l = Math.hypot(...o) || 1;
      [v[3], v[4], v[5]] = [o[0] / l, o[1] / l, o[2] / l];
    });
  });
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [
        rows[r][i],
        rows[r][(i + 1) % sides],
        rows[r + 1][(i + 1) % sides],
        rows[r + 1][i],
      ];
      for (const [p, q, s] of [
        [a, b, c],
        [a, c, d],
      ]) {
        const f = [
          (q[1] - p[1]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[1] - p[1]),
          (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]),
          (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]),
        ];
        if (Math.hypot(...f) > 1e-12) {
          out.push(...(f[0] * p[3] + f[1] * p[4] + f[2] * p[5] >= 0 ? [p, q, s] : [p, s, q]));
        }
      }
    }
  }
  // The ends: a fan each.
  for (const k of [0, path.length - 1]) {
    const m = mid(k);
    const d = k ? 1 : -1;
    const n = [
      path[k][0] - path[k - d]?.[0],
      path[k][1] - path[k - d]?.[1],
      path[k][2] - path[k - d]?.[2],
    ];
    const l = Math.hypot(...n) || 1;
    const c: V = [...m, n[0] / l, n[1] / l, n[2] / l, light * 0.8, k ? 1 : 0];
    for (let i = 0; i < sides; i++) {
      const [p, q] = [rows[k][i], rows[k][(i + 1) % sides]];
      const f = [
        (p[1] - c[1]) * (q[2] - c[2]) - (p[2] - c[2]) * (q[1] - c[1]),
        (p[2] - c[2]) * (q[0] - c[0]) - (p[0] - c[0]) * (q[2] - c[2]),
        (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]),
      ];
      out.push(...(f[0] * c[3] + f[1] * c[4] + f[2] * c[5] >= 0 ? [c, p, q] : [c, q, p]));
    }
  }
};

/** The rest mesh of a style, `fine` or not: its triangles' corners, each 8 floats (V), on the man's head. */
export const make = (style: number, fine: boolean, dense = false): Float32Array => {
  const out: V[] = [];
  // Dense: the close hair's underlayer, whose outline the strands fray.
  const [cols, rows] = dense
    ? [DENSE_COLS, DENSE_ROWS]
    : fine
      ? [FINE_COLS, FINE_ROWS]
      : [FAR_COLS, FAR_ROWS];
  // Loose ends are cut in tips, lock by lock: the bob's all round, the swept top's on its long side.
  const loose = (a: number) => looseAt(style, a);
  const {
    low,
    off,
    tip: cut = 1,
    give: moves = 1,
    light: lift = 1,
    crown = TOP_IN,
    relief = 1,
  } = SHELLS[style];
  const top = TOP - crown;
  const grid: V[][] = [];
  for (let r = 0; r <= rows + 1; r++) {
    // The last row tucks the shell's edge in to the scalp, a little lower: it has a thickness.
    const t = Math.min(r / rows, 1);
    const tuck = r > rows;
    grid.push(
      Array.from({ length: cols }, (_, i) => {
        const a = -Math.PI + (2 * Math.PI * (i + 0.5)) / cols;
        // The locks (the user, 2026-11-12): ridges that run down the shell, wavering, a groove
        // between two of them; fuller to the ends.
        const ridge = fine ? ridgeAt(style, a, t) : RIDGE_MEAN;
        const tip = fine ? cut * TIP_CUT * ridge ** 2 * loose(a) : 0;
        const y = Math.max(
          top + (low(a) - tip - top) * t ** FALL - (tuck ? TUCK_DROP : 0),
          LOWEST + LOWEST_CLEAR,
        );
        const p = scalp(
          a,
          y,
          tuck
            ? TUCK_OFF
            : off(a, t) +
                relief *
                  RELIEF *
                  (ridge ** RIDGE_SHARP - RIDGE_MEAN) *
                  (RELIEF_ROOT + RELIEF_GROW * t),
        );
        // Lighter where the light catches the top's turn, darker to the ends; strands round it.
        const light =
          (SHEEN + SHEEN_TOP * Math.exp(-(((t - SHEEN_AT) / SHEEN_W) ** 2)) - SHEEN_FALL * t) *
          (SHEEN_RIDGE + SHEEN_RIDGE_K * ridge) *
          lift;
        // A loose style's lower part swings with the run, as its cards do.
        const free = loose(a) * clamp((t - SWING_FROM) / SWING_OVER) ** SWING_SHARP * SWING * moves;
        return [...p, 0, 0, 0, tuck ? TUCK_LIGHT : light, free ** (1 / SWING_ROOT)];
      }),
    );
  }
  // The crown: a ring just round the top closes the shell.
  const cap = scalp(0, TOP - CROWN_IN, off(0, 0));
  grid.unshift(grid[0].map(() => [0, cap[1] + CROWN_UP, CROWN_AHEAD, 0, 0, 0, CROWN_LIGHT, 0]));
  sheet(out, grid, true, MIDDLE);
  if (dense) {
    SHELL.set(style, out.length);
  }
  const back = (y: number, o: number) => scalp(Math.PI, y, o);
  const sides = fine ? LOCK_SIDES : LOCK_SIDES_FAR;
  if (style == STYLE.PONYTAIL) {
    const [, y, z] = back(PONYTAIL_AT[0], PONYTAIL_AT[1]);
    lock(
      out,
      PONYTAIL.map(([dy, dz, r]) => [0, y + dy, z + dz, r]),
      sides,
      PONYTAIL_WIDE,
      PONYTAIL_LIGHT,
    );
  } else if (style == STYLE.BUN) {
    const [, y, z] = back(BUN_AT[0], BUN_AT[1]);
    const R = BUN_R;
    lock(
      out,
      [0, 0.25, 0.5, 0.75, 1].map(k => {
        const th = Math.PI * (BUN_FROM + BUN_ARC * k);
        // A ball leaning back and up off the head.
        return [
          0,
          y + BUN_LIFT + BUN_LIFT * k,
          z - BUN_BACK + R * (1 - Math.cos(th)),
          R * Math.sin(th),
        ];
      }),
      sides,
      BUN_WIDE,
      BUN_LIGHT,
    );
    out.forEach(v => (v[7] *= BUN_SWING));
  } else if (style == STYLE.BRAID) {
    const [, y, z] = back(BRAID_AT[0], BRAID_AT[1]);
    const n = fine ? BRAID_KNOTS : BRAID_KNOTS_FAR;
    lock(
      out,
      Array.from({ length: n }, (_, k) => {
        const t = k / (n - 1);
        return [
          0,
          y - BRAID_DROP * t,
          z + BRAID_OUT + BRAID_BOW * Math.sin(t * Math.PI * BRAID_BEND) - BRAID_IN * t,
          BRAID_R - BRAID_THIN * t ** 2,
        ];
      }),
      sides,
      BRAID_WIDE,
      BRAID_LIGHT,
      BRAID_PLAIT,
    );
  }
  // Loose strands that frame the face: off the temple, down in front of the ear to the jaw,
  // curling out at their ends. They sway with the run. The bob's sides are its own.
  const strand = (side: number, a0: number, len: number, r: number) => {
    const n = fine ? STRAND_POINTS : STRAND_POINTS_FAR;
    lock(
      out,
      Array.from({ length: n }, (_, k) => {
        const t = k / (n - 1);
        const [x, y, z] = scalp(
          side * (a0 - STRAND_IN * t + STRAND_WAVER * Math.sin(t * STRAND_WAVES)),
          STRAND_ROOT - len * t,
          STRAND_OFF + STRAND_WAVE * Math.sin(t * 3) + STRAND_CURL * t ** 3,
        );
        return [x, y, z, r * (1 - STRAND_TIP * t ** 2)];
      }),
      fine ? STRAND_SIDES : STRAND_SIDES_FAR,
      STRAND_WIDE,
      STRAND_LIGHT,
    );
  };
  for (const [side, a0, len, r] of STRANDS[style] ?? []) {
    strand(side, a0, len, r);
  }
  return new Float32Array(out.flat());
};

/**
 * The hair as cards of strands, layered as in recent games: a dense dark base on the
 * skull that never moves, clumps over it of which some move, a few thin flyaways that all do; the
 * locks (tail, bun, braid, face strands) as cards wound round their paths. Nine floats a vertex:
 * place, normal, how light, how free (the share of the run's swing and the flutter it takes), its
 * layer: CARD_BASE - CARD_STEP * (card + across), across 0 to 1, the card's id telling the shader
 * its kind (below 100 the base, below 200 a clump, then a flyaway).
 */
const makeCards = (style: number) => {
  LAID = [];
  make(style, true);
  const locks = LAID;
  LAID = undefined;
  const {
    low,
    off,
    comb,
    clump,
    tip: cut = 1,
    cards = 1,
    broad = 1,
    fray: stray = 1,
    give: moves = 1,
    light: bright = 1,
    crown = TOP_IN,
    relief = 1,
  } = SHELLS[style];
  const top = TOP - crown;
  let seed = 0x9e3779b9 ^ (style * 7919);
  const rnd = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d);
    seed = Math.imul(seed ^ (seed >>> 12), 0x297a2d39);
    return ((seed ^= seed >>> 15) >>> 0) / 4294967296;
  };
  const out: number[] = [];
  /** A ribbon through points [x, y, z, nx, ny, nz, half width, light, free]. */
  const ribbon = (pts: number[][], id: number) => {
    const rows = pts.map((p, k) => {
      const q = pts[Math.min(k + 1, pts.length - 1)];
      const r = pts[Math.max(k - 1, 0)];
      const d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]];
      const x = [p[4] * d[2] - p[5] * d[1], p[5] * d[0] - p[3] * d[2], p[3] * d[1] - p[4] * d[0]];
      const w = p[6] / (Math.hypot(...x) || 1);
      return [0, 1].map(e => [
        p[0] + x[0] * w * (e * 2 - 1),
        p[1] + x[1] * w * (e * 2 - 1),
        p[2] + x[2] * w * (e * 2 - 1),
        p[3],
        p[4],
        p[5],
        p[7],
        p[8],
        CARD_BASE - CARD_STEP * (id + 0.02 + 0.96 * e),
        // How far along the card, root to tip.
        k / (pts.length - 1),
      ]);
    });
    for (let k = 0; k + 1 < rows.length; k++) {
      const [a, b, c, d] = [rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]];
      for (const v of [a, b, c, a, c, d]) {
        out.push(...v);
      }
    }
  };
  const loose = (a: number) => looseAt(style, a);
  const SEG = 8;
  // [cards, depth in the shell's offset, lift (m), half width (m), how light, id base, moving share, fray]
  // Thin bands in successive layers, the deepest dark and still, each one out lighter and freer.
  const LAYERS: number[][] = [
    [300, 0.55, 0.0006, 0.006, 0.5, 0, 0, 0.01],
    [300, 0.75, 0.0012, 0.005, 0.68, 100, 0, 0.03],
    [300, 0.9, 0.002, 0.0045, 0.82, 100, 0.25, 0.05],
    [260, 1, 0.003, 0.004, 0.95, 100, 0.35, 0.14],
    // Flyaways, many and long: they leave the outline, so it is no block.
    [120, 1.05, 0.004, 0.002, 0.9, 200, 1, 0.14],
  ];
  for (const [count, depth, lift, half, light, base, moving, fray] of LAYERS) {
    for (let c = 0; c < count * cards; c++) {
      const a0 = -Math.PI + 2 * Math.PI * rnd();
      // Short clumps start anywhere over the head, the last ones ending on the edge.
      const t0 = base ? (clump ? (1 - clump) * rnd() ** 0.7 : 0.3 * rnd() ** 2) : 0.08 * rnd();
      const end = base && clump ? t0 + clump : 1;
      const up = lift * (0.6 + 0.8 * rnd());
      const drift = (rnd() - 0.5) * (base == 200 ? 0.2 : 0.3);
      const hw = broad * half * (0.7 + 0.6 * rnd());
      // Past the edge: at the back and sides, and all round a loose style; never over the face.
      const past = (Math.abs(a0) > 1.15 || loose(a0) ? 1 : 0) * stray * fray * (0.3 + rnd());
      const give = (rnd() < moving ? 1 : moving ? 0.08 : 0) * (loose(a0) ? 1 : 0.35) * moves;
      const lit = bright * light * (0.85 + 0.3 * rnd());
      if (base == 200 && Math.abs(a0) < 0.9 && !loose(a0)) {
        continue;
      }
      const pts: number[][] = [];
      for (let k = 0; k <= SEG; k++) {
        const u = k / SEG;
        const t = t0 + (end + past - t0) * u;
        const tt = Math.min(t, 1);
        const a = a0 + drift * u + 0.02 * Math.sin(u * 5 + c) + (comb?.(a0) ?? 0) * u;
        const ridge = ridgeAt(style, a, tt);
        // The loose ends' tips, as the shell cuts them: a lock's ridge reaches lower.
        const tip = cut * TIP_CUT * ridge ** 2 * loose(a);
        const y = Math.max(top + (low(a) - tip - top) * tt ** FALL, LOWEST + LOWEST_CLEAR);
        // A clump's root starts under the base and rises out of it: no row of cut ends on the crown.
        const o =
          (off(a, tt) +
            relief *
              RELIEF *
              (ridge ** RIDGE_SHARP - RIDGE_MEAN) *
              (RELIEF_ROOT + RELIEF_GROW * tt)) *
            depth +
          up * (base ? Math.min(1, u * 5) : 1) +
          // A flyaway arches off the head toward its tip.
          (base == 200 ? stray * 0.008 * u * u : base == 100 && moving > 0.3 ? 0.002 * u * u : 0) +
          // A crop's clump lifts at its tip, over the next one's root.
          (base && clump ? 0.003 * u * u : 0) -
          (base ? 0.002 * Math.max(1 - u * 5, 0) : 0);
        const p = scalp(a, y, o);
        const n = scalp(a, y, o + 0.01).map((v, i) => (v - p[i]) / 0.01);
        // Past the shell's edge a strand falls straight down.
        p[1] -= Math.max(t - 1, 0) * 0.12;
        const free = give * clamp((t - 0.4) / 0.8) ** 1.6;
        pts.push([
          ...p,
          ...n,
          hw * Math.min(1, (base ? 0.15 : 0.35) + u * 5) * (1 - (base ? 0.75 : 0.45) * u * u),
          lit * (0.8 + 0.2 * u),
          free,
        ]);
      }
      ribbon(pts, base + (c % (base == 200 ? 80 : 100)));
    }
  }
  // The locks: cards round each path, a dense core and strands outside it; a lock swings as a whole.
  for (const { path, wide, plait, light } of locks) {
    const n = path.length;
    // Catmull-Rom through the path's points: a lock of few points bends smoothly.
    const at = (s: number) => {
      const k = Math.min(Math.floor(s), n - 2);
      const f = s - k;
      const [a, b, c, d] = [k - 1, k, k + 1, k + 2].map(j => path[Math.min(Math.max(j, 0), n - 1)]);
      return [0, 1, 2, 3].map(
        i =>
          b[i] +
          0.5 *
            f *
            (c[i] -
              a[i] +
              f * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + f * (3 * (b[i] - c[i]) + d[i] - a[i]))),
      );
    };
    const steps = (n - 1) * 6;
    for (const [count, depth, half, light2, base] of [
      [16, 0.55, 1.3, 0.6, 0],
      [30, 0.8, 0.9, 0.85, 100],
      [44, 1, 0.75, 1, 100],
    ]) {
      for (let c = 0; c < count; c++) {
        const th0 = (2 * Math.PI * (c + rnd() * 0.6)) / count;
        const lit = light * light2 * (0.85 + 0.3 * rnd());
        const [deep, twist] = [depth * (0.9 + 0.2 * rnd()), (rnd() - 0.5) * 0.8];
        const pts: number[][] = [];
        for (let k = 0; k <= steps; k++) {
          const s = (k / steps) * (n - 1);
          const t = s / (n - 1);
          const [px, py, pz, r] = at(s);
          const [qa, qb] = [at(Math.max(s - 0.05, 0)), at(Math.min(s + 0.05, n - 1))];
          const d = [qb[0] - qa[0], qb[1] - qa[1], qb[2] - qa[2]];
          const l = Math.hypot(...d) || 1;
          const upv = [0, -d[2] / l, d[1] / l];
          const knot = plait ? 1 + plait * Math.abs(Math.sin(t * Math.PI * 4)) : 1;
          const th = th0 + (plait ? t * 6 : twist * t);
          const [cx, cy] = [Math.cos(th) * r * wide * knot * deep, Math.sin(th) * r * knot * deep];
          const nn = [Math.cos(th) * wide, upv[1] * Math.sin(th), upv[2] * Math.sin(th)];
          const nl = Math.hypot(...nn) || 1;
          const w = ((Math.PI * r * (wide + 1)) / count) * half * knot;
          pts.push([
            px + cx,
            py + upv[1] * cy,
            pz + upv[2] * cy,
            nn[0] / nl,
            nn[1] / nl,
            nn[2] / nl,
            w * Math.min(1, 0.3 + t * 6) * (1 - 0.6 * t ** 4),
            lit * (0.7 + 0.3 * t),
            t ** 1.5 / 0.6,
          ]);
        }
        ribbon(pts, base + (c % (base == 200 ? 80 : 100)));
      }
    }
  }
  return new Float32Array(out);
};
const carded = new Map<number, Float32Array>();
/** The cards of `style`, made once. */
export const cardsOf = (style: number) => {
  let m = carded.get(style);
  if (!m) {
    carded.set(style, (m = makeCards(style)));
  }
  return m;
};

/** The locks make() lays, while it runs for makeCards(). */
let LAID: { path: number[][]; wide: number; plait: number; light: number }[] | undefined;
/** How many vertices the dense shell of each style has before its locks (make()). */
export const SHELL = new Map<number, number>();
