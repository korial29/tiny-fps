// Kazehime's hair: black, parted over her brow, gathered in three long falls behind her and a lock before
// each ear; strands laid side by side, each to its own point.
import { HAIR_ROOT, HAIR_SPAN, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { along, blend } from '../shape/vec';
import { by, hang, rows } from './bench';
import type { Bench, Build } from './bench';
import { frameOf, lineOf, steps, weave } from './cloth';
import { CHAINS, JOINT as J } from './data/joints';
import type { Chain } from './data/joints';
import { GLEAM, HAIR, PAPER, RED } from './data/paint';
import { at } from './robe';
import { chance } from './paint';

/** The hair's edge round her head: degrees from ahead, height. */
const EDGE: readonly (readonly [deg: number, y: number])[] = [
  [0, 2.768],
  [22, 2.752],
  [38, 2.715],
  [50, 2.655],
  [60, 2.56],
  [72, 2.46],
  [95, 2.415],
  [140, 2.36],
  [180, 2.34],
];
const MIDDLE: Vec3 = [0, 2.655, 0.022];
const [WIDE, TALL, FRONT, BACK] = [0.147, 0.192, 0.192, 0.172];

const cap = (b: Bench) => {
  const n = by(b, 12, 26, 44);
  // Combed from the part back and down: ridges that follow it.
  const ridge = (u: number, v: number) => Math.sin(u * TAU * by(b, 5, 9, 16) + Math.sin(v * 3) * 2);
  weave(
    {
      f: (u, v) => {
        const a = (u * 2 - 1) * Math.PI;
        const low = at(EDGE, Math.abs((a * 360) / TAU))[1];
        const y = MIDDLE[1] + TALL - (MIDDLE[1] + TALL - low) * v ** 1.6;
        const k = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - MIDDLE[1]) / TALL) ** 2));
        // Below its widest it falls straight, drawn in a little to the nape.
        const r =
          (k - 0.12 * clamp((MIDDLE[1] - y) / 0.3, 0, 1)) *
          (1 + (b.q ? 0.016 * ridge(u, v) * v : 0));
        const part = 0.014 * Math.exp(-((a / 0.09) ** 2)) * (v > 0 ? 1 : 0);
        return [
          MIDDLE[0] + Math.sin(a) * WIDE * r,
          y - part,
          MIDDLE[2] - Math.cos(a) * (Math.cos(a) > 0 ? FRONT : BACK) * r,
        ];
      },
      us: steps(0, 1, n),
      vs: steps(0, 1, by(b, 5, 9, 16)),
      away: p => sub(p, MIDDLE),
      dye: (u, v) => blend(HAIR, GLEAM, clamp(0.35 + 0.5 * ridge(u, v), 0, 1) * 0.5),
      layer: (_, v) => HAIR_ROOT - HAIR_SPAN * (0.1 + 0.25 * v),
      closed: true,
    },
    () => b.on(J.HEAD),
  );
};

/** A strand: `x` and `z` off the chain's line where it is widest, half its width and its thickness, where it ends, its own wave. */
interface Strand {
  x: number;
  z: number;
  w: number;
  t: number;
  end: number;
  wave: number;
  phase: number;
}
const strand = (b: Bench, chain: Chain, s: Strand, side: Vec3, from: number) => {
  const seen = frameOf(lineOf(chain), side);
  const n = chain.j.length;
  const root = b.torn ? 0.8 : 1;
  const place = (v: number) => {
    const { p, s: x, f, t } = seen(v);
    const k = clamp((v - from) / 1.4, 0, 1);
    const go = k * (b.torn ? 1 + 0.9 * clamp(v - 0.9, 0, 1) : 1);
    const w = s.wave * k * v * (b.torn ? 2.4 : 1);
    return {
      p: along(
        along(p, x, s.x * (0.5 * root + 0.5 * go) + w * Math.sin(v * 2.1 + s.phase)),
        f,
        s.z * (0.4 + 0.6 * k) + 0.6 * w * Math.cos(v * 1.7 + s.phase),
      ),
      x,
      f,
      t,
    };
  };
  hang(b, chain, {
    f: (u, v) => {
      const { p, x, f } = place(v);
      const k = clamp((s.end - v) / (s.end - from), 0, 1);
      const thin = Math.min(1, k * 1.9) ** 0.8 * (0.62 + 0.38 * clamp((v - from) * 1.6, 0, 1));
      const a = u * TAU;
      return along(along(p, x, Math.cos(a) * s.w * thin), f, Math.sin(a) * s.t * thin);
    },
    us: steps(0, 1, by(b, 3, 4, 5)),
    vs: rows(from, n, by(b, 2, 4, 6)),
    away: p => {
      // Off the strand's own middle at that height.
      let best = place(from).p;
      let d = Infinity;
      for (let v = from; v <= s.end; v += 0.25) {
        const q = place(v).p;
        const l = Math.hypot(...sub(q, p));
        if (l < d) {
          [d, best] = [l, q];
        }
      }
      return sub(p, best);
    },
    hem: () => s.end,
    dye: (u, v) =>
      blend(
        HAIR,
        GLEAM,
        clamp(0.25 + 0.35 * Math.sin(u * TAU + 1) + 0.25 * Math.sin(s.phase * 3 + v), 0, 1),
      ),
    layer: (_, v) => HAIR_ROOT - HAIR_SPAN * clamp(0.3 + (0.7 * v) / n, 0, 1),
    closed: true,
  });
};

/** A fall of hair: `count` strands across `wide`. */
const fall = (
  b: Bench,
  chain: Chain,
  count: number,
  wide: number,
  seed: number,
  side: Vec3,
  from: number,
  w: number,
) => {
  const n = chain.j.length;
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
    strand(
      b,
      chain,
      {
        x: t * wide,
        z: (i % 2 ? 0.02 : -0.014) - 0.03 * t * t,
        w: w * (0.85 + 0.35 * chance(i, seed)),
        t: w * 0.55,
        end: n - 0.95 * chance(i, seed + 1) * (0.35 + 0.65 * Math.abs(t)),
        wave: 0.008 + 0.016 * chance(i, seed + 2),
        phase: TAU * chance(i, seed + 3),
      },
      side,
      from,
    );
  }
};

export const crown: Build = cap;
/** One of the three falls: the middle one, the right one, the left one. */
export const mane =
  (n: number): Build =>
  b => {
    const [count, w] = [by(b, 3, 5, 7), by(b, 0.075, 0.052, 0.04)];
    fall(b, CHAINS.hair[n], count, n ? 0.085 : 0.125, n + 1, [1, 0, [0, 0.35, -0.35][n]], -0.11, w);
    if (b.q && !n) {
      // A white paper tie holds the falls together under the nape.
      weave(
        {
          f: (u, v) => {
            const a = u * TAU;
            return [
              Math.sin(a) * 0.155,
              2.33 + (v - 0.5) * 0.055 + 0.01 * Math.cos(a),
              0.2 - Math.cos(a) * 0.075 - (v - 0.5) * 0.02,
            ];
          },
          us: steps(0, 1, by(b, 6, 12, 24)),
          vs: steps(0, 1, 2),
          away: p => [p[0], 0, p[2] - 0.2],
          dye: (_, v) => (v > 0.4 && v < 0.6 ? RED : PAPER),
          layer: -1,
          closed: true,
        },
        () => b.on(CHAINS.hair[0].j[0], true),
      );
    }
  };

/** A lock before each ear, wound in white at its middle. */
export const locks: Build = b => {
  CHAINS.locks.forEach((chain, n) => {
    fall(b, chain, by(b, 1, 3, 2), 0.02, 7 + n, [1, 0, 0], -0.25, by(b, 0.034, 0.024, 0.0175));
    if (b.q) {
      const seen = frameOf(lineOf(chain), [1, 0, 0]);
      hang(b, chain, {
        f: (u, v) => {
          const { p, s, f } = seen(v);
          return along(along(p, s, Math.cos(u * TAU) * 0.036), f, Math.sin(u * TAU) * 0.026);
        },
        us: steps(0, 1, by(b, 5, 8, 14)),
        vs: steps(0.62, 0.98, by(b, 1, 3, 6)),
        away: p => sub(p, seen(0.8).p),
        dye: (_, v) => (Math.floor((v - 0.62) / 0.06) % 2 ? RED : PAPER),
        layer: -1,
        closed: true,
      });
    }
  });
};
