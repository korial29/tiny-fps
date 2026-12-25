// Kazehime's head: a porcelain face, calm as a mask, inked eyes and a red mark; her crest of steel; and what
// the eye of the cyclone makes of it, cracks with her light in them.
import { GLOSS, MOTTLED, SHINE, add, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { loft } from '../dread/forge';
import type { Ink } from '../dread/forge';
import { vertex } from '../shape/emit';
import { along, blend } from '../shape/vec';
import { by, hang } from './bench';
import type { Bench, Build } from './bench';
import { steps, stroke, weave } from './cloth';
import { CHAINS, JOINT as J, JOINTS } from './data/joints';
import { INK, IRON, PORCELAIN, RED, SHADE, STEEL } from './data/paint';
import { EYE, HEAD_AT, MASK, MOUTH } from './data/shape';
import { CRACKS, SHARD } from './data/face';
import { cold, glow, plain } from './paint';
import { at } from './robe';

const bump = (x: number, s: number) => Math.exp(-(x * x) / (s * s));
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** How far her features stand out of the mask at (x, y). */
const relief = (x: number, y: number) => {
  const a = Math.abs(x);
  let h = 0;
  // The nose: a narrow ridge from between the brows to its tip.
  const t = clamp((2.632 - y) / 0.084, 0, 1);
  const under = smooth((y - 2.533) / 0.014);
  h +=
    (0.006 + 0.021 * t ** 1.3) * bump(x, 0.0085 + 0.0065 * t) * under * smooth((2.668 - y) / 0.04);
  h += 0.006 * bump(a - 0.0115, 0.007) * bump(y - 2.55, 0.009);
  // The sockets, the lids over the eyes, the brows, the cheeks.
  h -= 0.0095 * bump(a - 0.046, 0.036) * bump(y - 2.618, 0.022);
  h += 0.0055 * bump(a - EYE.x, 0.026) * bump(y - 2.611, 0.012);
  h += 0.004 * bump(a - 0.05, 0.04) * bump(y - 2.652, 0.014);
  h += 0.005 * bump(a - 0.062, 0.032) * bump(y - 2.562, 0.026);
  // The lips: two small swells and the line between; the chin.
  h += 0.0075 * bump(x, 0.024) * bump(y - 2.5025, 0.0065);
  h += 0.008 * bump(x, 0.019) * bump(y - 2.488, 0.0065);
  h -= 0.003 * bump(x, 0.024) * bump(y - 2.4952, 0.0022);
  h -= 0.0035 * bump(x, 0.03) * bump(y - 2.474, 0.007);
  h += 0.004 * bump(x, 0.026) * bump(y - 2.45, 0.014);
  return h;
};
/** The mask at `x` across (its rim at its half width), height `y`, `off` it. */
export const maskAt = (x: number, y: number, off = 0): Vec3 => {
  const [, w, ahead] = at(MASK, y);
  const k = clamp(x / w, -1, 1);
  const c = Math.sqrt(1 - k * k * 0.985);
  return [
    x + off * k * 0.8,
    y,
    HEAD_AT[2] - ahead * (0.14 + 0.86 * c ** 0.82) - relief(x, y) - off * c,
  ];
};
const AHEAD: Vec3 = [0, 0, -1];

const face = (b: Bench, out: number[]) => {
  const [lo, hi] = [MASK[0][0], MASK[MASK.length - 1][0]];
  // Closer rows and columns where the features are.
  const n = by(b, 8, 16, 32);
  const us = steps(-1, 1, n).map(t => Math.sin(t * 1.5) / Math.sin(1.5));
  weave(
    {
      f: (u, y) => maskAt(clamp(u, -1, 1) * at(MASK, Math.min(y, hi))[1], y),
      us,
      vs: steps(lo, hi, by(b, 8, 17, 38)),
      away: () => AHEAD,
      dye: (u, _, p) => {
        const a = Math.abs(p[0]);
        // Porcelain; a cold shade at the rim and in the sockets, red lips, a breath of red at the eyes' corners.
        let c = blend(PORCELAIN, SHADE, 0.75 * clamp((Math.abs(u) - 0.72) / 0.28, 0, 1) ** 1.5);
        c = blend(c, SHADE, 0.15 * bump(a - 0.042, 0.03) * bump(p[1] - 2.624, 0.014));
        if (b.q) {
          c = blend(c, RED, 0.5 * bump(a - 0.088, 0.018) * bump(p[1] - 2.612, 0.014));
        }
        return c;
      },
      layer: MOTTLED,
    },
    () => out,
  );
};

/** Her eyes, her lips and her marks, laid on the mask. */
const paint = (b: Bench, out: number[]) => {
  const off = (h: number) => (x: number, y: number) => maskAt(x, y, h);
  const light = glow(b, 0.85);
  const n = by(b, 3, 8, 14);
  for (const s of [1, -1]) {
    /** An eye's edge at `t` across it from the nose, `k` 1 its upper lid, -1 its lower. */
    const lid = (t: number, k: number): [number, number] => [
      s * (EYE.x + (t * 2 - 1) * EYE.half),
      EYE.y +
        EYE.rise * (t * 2 - 1) +
        k * EYE.open * Math.sin(Math.PI * t ** 0.85) * (k > 0 ? 1 : 0.62) * (b.torn ? 1.25 : 1),
    ];
    const line = (
      f: (t: number) => readonly [number, number, number],
      rgb: readonly number[],
      h: number,
      m = n,
      layer = -1,
    ) => stroke(out, off(h), steps(0, 1, m).map(f), rgb, layer, AHEAD);
    // The eye: black from lid to lid, a slip of her light in it.
    line(
      t => {
        const [x, y1] = lid(t, 1);
        const [, y0] = lid(t, -1);
        return [x, (y0 + y1) / 2, Math.max(0.0008, (y1 - y0) / 2)];
      },
      INK,
      0.0012,
    );
    if (b.torn) {
      line(
        t => {
          const [x, y1] = lid(0.06 + 0.88 * t, 1);
          const [, y0] = lid(0.06 + 0.88 * t, -1);
          return [x, (y0 + y1) / 2, Math.max(0.0005, ((y1 - y0) / 2) * 0.72)];
        },
        light.rgb,
        0.002,
        n,
        light.layer,
      );
    } else if (b.q) {
      line(
        t => {
          const [x, y] = lid(0.36 + 0.26 * t, 0);
          return [x, y - 0.0006, 0.0052 * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 2))];
        },
        light.rgb.map(v => v * 0.75),
        0.002,
        by(b, 2, 4, 8),
        light.layer,
      );
    }
    // The ink: along the upper lid, thickest outside, and on past it in a long upward stroke.
    line(
      t => {
        if (t < 0.62) {
          const [x, y] = lid(t / 0.62, 1);
          return [x, y + 0.0012, 0.001 + 0.0024 * t];
        }
        const k = (t - 0.62) / 0.38;
        const [x, y] = lid(1, 1);
        return [x + s * 0.027 * k, y + 0.0015 + 0.015 * k ** 1.3, 0.0026 * (1 - k) + 0.0004];
      },
      INK,
      0.0022,
      by(b, 4, 12, 22),
    );
    if (b.q) {
      // A thin line under it, and the brow: short, high, a brush's touch.
      line(
        t => {
          const [x, y] = lid(0.45 + 0.55 * t, -1);
          return [x + s * 0.006 * t, y - 0.0035 - 0.001 * t, 0.0008 * (1 - t) + 0.0004];
        },
        RED,
        0.002,
        by(b, 2, 4, 8),
      );
      line(
        t => [
          s * (0.029 + 0.052 * t),
          2.656 + 0.014 * Math.sin(t * 2.3) + 0.004 * t,
          0.0036 * Math.sin(Math.PI * (0.12 + 0.86 * t)) + 0.0003,
        ],
        INK,
        0.0018,
        by(b, 3, 6, 12),
      );
    }
  }
  // The mark on her brow: a flame of three strokes, blown upward.
  for (const [x, lean, y0, y1, w] of b.q
    ? [
        [0, 0, 2.648, 2.712, 0.0062],
        [0.0135, 0.006, 2.662, 2.7, 0.0036],
        [-0.0135, -0.006, 2.662, 2.7, 0.0036],
      ]
    : [[0, 0, 2.645, 2.712, 0.011]]) {
    stroke(
      out,
      off(0.0018),
      steps(0, 1, by(b, 2, 5, 9)).map(t => [
        x + lean * t * t * 2,
        y0 + (y1 - y0) * t,
        w * Math.sin(Math.PI * (0.05 + 0.92 * t) ** 0.7) + 0.0003,
      ]),
      RED,
      -1,
      AHEAD,
    );
  }
  // Small lips, red in their middle.
  const half = MOUTH.half;
  for (const [y, h, k] of [
    [2.5007, 0.0046, 1],
    [2.4903, 0.0054, 0.8],
  ]) {
    stroke(
      out,
      off(0.0014),
      steps(-1, 1, by(b, 2, 6, 14)).map(t => [
        t * half * k,
        y - 0.0016 * t * t,
        h * Math.sqrt(Math.max(0.004, 1 - t * t)) * (h < 0.005 ? 1 - 0.22 * bump(t, 0.25) : 1),
      ]),
      blend(RED, INK, 0.12),
      GLOSS,
      AHEAD,
    );
  }
  if (b.q) {
    stroke(
      out,
      off(0.0026),
      steps(-1, 1, by(b, 2, 6, 12)).map(t => [
        t * half * 1.08,
        2.4953 + 0.0012 * t * t,
        0.0009 * (1.1 - Math.abs(t)),
      ]),
      INK,
      -1,
      AHEAD,
    );
  }
  if (b.torn) {
    cracks(b, out);
  }
};

const cracks = (b: Bench, out: number[]) => {
  const light = glow(b);
  const lay = (h: number) => (x: number, y: number) => maskAt(x, y, h);
  for (const [k, way] of CRACKS.entries()) {
    if (!b.q && k > 1) {
      break;
    }
    const wide = by(b, 0.0045, 0.0026, 0.0019) * (k ? 0.8 : 1.15);
    const path = way.map(([x, y], i) => [x, y, wide * (1 - (0.8 * i) / way.length)] as const);
    if (b.q) {
      stroke(
        out,
        lay(0.0028),
        path.map(([x, y, w]) => [x, y, w * 2.1]),
        INK,
        -1,
        AHEAD,
      );
    }
    stroke(out, lay(0.0034), path, light.rgb, light.layer, AHEAD);
  }
  // A shard is gone from her cheek: the light behind the porcelain.
  const c = SHARD.reduce(([a, d], [x, y]) => [a + x / SHARD.length, d + y / SHARD.length], [0, 0]);
  // Cut in rings from its rim to its middle, each corner laid on the cheek: one flat piece sank in its curve.
  const rings = steps(0, 1, by(b, 1, 2, 4));
  const poly = (k: number, h: number, rgb: readonly number[], layer: number) =>
    SHARD.forEach((p, i) => {
      const ends = [p, SHARD[(i + 1) % SHARD.length]];
      const at = (e: number, t: number) => {
        const to = (n: 0 | 1) =>
          c[n] + (ends[0][n] + (ends[1][n] - ends[0][n]) * e - c[n]) * k * (1 - t);
        return lay(h)(to(0), to(1));
      };
      for (const [n, t1] of rings.slice(1).entries()) {
        const t0 = rings[n];
        for (const [e0, e1] of [
          [0, 0.5],
          [0.5, 1],
        ]) {
          const [q, r, u, w] = [at(e0, t0), at(e1, t0), at(e1, t1), at(e0, t1)];
          for (const x of [q, r, u, q, u, w]) {
            vertex(out, x, unit(AHEAD), rgb as number[], layer);
          }
        }
      }
    });
  poly(1.2, 0.005, INK, -1);
  poly(0.82, 0.0065, light.rgb, light.layer);
};

/** A blade of steel along `pts`, `wide` at each, a ridge down its middle; `flat` the way its edge lies. */
export const horn = (
  out: number[],
  pts: readonly Vec3[],
  wide: readonly number[],
  thick: number,
  flat: Vec3,
  ink: Ink,
) => {
  loft(
    out,
    pts.map((p, i) => {
      const t = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      const s = unit(cross(t, flat));
      const w = wide[i];
      const h = thick * Math.min(1, w / wide[1]);
      return [along(p, s, w), along(p, flat, h), along(p, s, -w), along(p, flat, -h)];
    }),
    ink,
  );
};

/** Her crest: a band across her brow, two long crescents that rise from it like a wind parted, a crystal of ice. */
const crest = (b: Bench, out: number[]) => {
  const steel: Ink = {
    layer: SHINE,
    q: b.q,
    tint: p => STEEL.map(v => v * (0.8 + 0.5 * clamp((p[1] - 2.7) * 3, 0, 1))),
  };
  const iron: Ink = { layer: SHINE, q: b.q, tint: () => IRON };
  const n = by(b, 5, 10, 18);
  for (const s of [1, -1]) {
    // In the eye her left one is broken half way.
    const upTo = b.torn && s < 0 ? 0.5 : 1;
    for (const [k, r, rise, w, back] of [
      [0, 0.17, 0.33, 0.026, 0],
      ...(b.q ? [[1, 0.125, 0.19, 0.015, 0.012]] : []),
    ]) {
      const ts = steps(0, upTo, n);
      horn(
        out,
        ts.map(t => {
          const a = -0.25 + t * 2.0;
          return [
            s * (0.018 + r * Math.sin(Math.max(0, a) * 0.98 + 0.12) * 1.02),
            2.768 + k * 0.012 + rise * t ** 1.35,
            -0.168 + back + 0.075 * t * t,
          ] as Vec3;
        }),
        ts.map(t =>
          upTo < 1 && t > upTo * 0.8
            ? 0.0015 + 0.14 * (upTo - t)
            : w * Math.sin(Math.PI * (0.12 + 0.88 * t) ** 0.8) + 0.0012,
        ),
        0.006,
        [0, 0.12, 1],
        steel,
      );
    }
    if (b.q) {
      // The band back over her temple into her hair.
      stroke(
        out,
        (x, y) => [s * 0.143 * Math.sin(x), 2.762 - 0.012 * x + y, -0.168 * Math.cos(x) + 0.004],
        steps(0, 1.5, by(b, 3, 6, 12)).map(t => [t, 0, 0.0095 - 0.003 * t]),
        STEEL,
        SHINE,
        [s, 0, -1],
      );
    }
  }
  // The crystal: six short points round a lit heart.
  const c: Vec3 = [0, 2.782, -0.182];
  const spoke = by(b, 3, 6, 6);
  for (let i = 0; i < spoke; i++) {
    const a = (i * TAU) / spoke + TAU / 4;
    const d: Vec3 = [Math.cos(a), Math.sin(a), 0];
    const l = i % 3 ? 0.034 : 0.052;
    horn(
      out,
      [0, 0.45, 1].map(t => along(c, d, 0.006 + l * t)),
      [0.005, 0.0085, 0.0008],
      0.006,
      [0, 0, 1],
      steel,
    );
  }
  const { rgb, layer } = glow(b, 0.8);
  horn(
    out,
    [add(c, [0, -0.014, -0.004]), add(c, [0, 0, -0.004]), add(c, [0, 0.014, -0.004])],
    [0.001, 0.009, 0.001],
    0.009,
    [0, 0, 1],
    { layer, q: b.q, tint: () => (b.dead ? cold(0.4) : rgb) },
  );
  horn(
    out,
    [
      [0, 2.735, -0.166],
      [0, 2.765, -0.172],
      [0, 2.8, -0.17],
    ],
    [0.004, 0.016, 0.004],
    0.006,
    [0, 0, 1],
    iron,
  );
};

export const head: Build = b => {
  const out = b.on(J.HEAD);
  face(b, out);
  paint(b, out);
  crest(b, out);
};

/** Her neck, bent between her chest and her head. */
export const neck: Build = b => {
  const [lo, hi] = [JOINTS[J.NECK].at, JOINTS[J.HEAD].at];
  hang(b, CHAINS.neck, {
    f: (u, v) => {
      const p = [0, 1, 2].map(k => lo[k] + (hi[k] - lo[k]) * v) as Vec3;
      const r = 0.05 + 0.012 * bump(v + 0.6, 0.6);
      return [p[0] + Math.sin(u * TAU) * r, p[1], p[2] - Math.cos(u * TAU) * r];
    },
    us: steps(0, 1, by(b, 7, 12, 20)),
    vs: [-0.7, -0.3, 0, 0.25, 0.5, 0.75, 1, 1.3],
    away: p => [p[0], 0, p[2] - lo[2]],
    dye: plain(blend(PORCELAIN, SHADE, 0.35), undefined, 0.1),
    layer: MOTTLED,
    closed: true,
  });
};
