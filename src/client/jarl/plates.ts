// The Jarl's iron, leather and straps (data/wear.ts), fitted on his skin (wrap.ts): the lames over
// his right shoulder, the bracers, the greaves, the belt and its skirt, the harness; then the marks
// on his hide, its round spots and its healed cuts.
import { FORGED, GILT, add, cross, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { tube } from '../shape/sweep';
import { ease } from '../shape/ease';
import { body, holdOf } from './body';
import { BLOOD, BRONZE, EDGE, IRON, LEATHER, SCAR, SPOT, STRAP } from './data/paint';
import { APRON, BELT, BRACER, CUTS, GREAVE, KNEE, LAMES, SKIRT } from './data/wear';
import { meet, wayOut } from './field';
import type { Net } from './field';
import type { Hold, Tailor } from './skin';
import { furred } from './tuft';
import {
  ARM_FRAME,
  UPRIGHT,
  cut,
  dice,
  downArm,
  hide,
  mirrored,
  plate,
  rimmed,
  round,
  strap,
  upright,
  worn,
} from './wrap';

/** A spike from `p` along the unit `d`, `long`, `r` thick at its root. */
export const spike = (
  o: number[],
  p: Vec3,
  d: Vec3,
  long: number,
  r: number,
  lod: number,
  rgb = EDGE,
) =>
  tube(
    o,
    [0, 0.12, 0.5, 1].map(t => add(p, d.map(v => v * long * t) as Vec3)),
    i => [[r * 1.25, r, r * 0.55, 0.0005][i]],
    lod > 2 ? 8 : 5,
    (_, i) => (i < 2 ? BRONZE : mix(IRON, rgb, i / 3)),
    Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0],
    false,
    FORGED,
  );
/** A round stud's head on him at `p`. */
const stud = (o: number[], p: Vec3, r: number, lod: number) => {
  const n = wayOut(body, p);
  tube(
    o,
    [0, 0.6, 1].map(t => add(p, n.map(v => v * r * t) as Vec3)),
    i => [[r, r * 0.8, 0.0004][i]],
    lod > 2 ? 7 : 4,
    () => BRONZE,
    Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0],
    false,
    GILT,
  );
};

/** The lames over his right shoulder: they go half with the arm. */
export const lames = (t: Tailor, lod: number) =>
  LAMES.forEach(([y0, y1, off, half, spiked]) => {
    const f = round(
      downArm(y0, y1),
      ARM_FRAME,
      [Math.PI / 2 - half, Math.PI / 2 + half],
      off,
      undefined,
      0.32,
    );
    const o = plate(f, lod, 26, 6, 0.014, rimmed(0.16));
    if (spiked && lod) {
      for (const u of [0.24, 0.5, 0.76]) {
        const p = f(u, 0.55);
        spike(o, p, wayOut(body, p, 0.02), spiked * (u === 0.5 ? 1 : 0.7), 0.021, lod);
      }
    }
    t.hang(o, [J.CHEST, J.ARM_R, 0.6]);
  });

/** The bracers: leather round the forearm, an iron plate along its back ridged with bronze. */
export const bracers = (t: Tailor, lod: number) => {
  const [a, b] = BRACER;
  const under = plate(
    round(downArm(a + 0.03, b), ARM_FRAME, [0, 2 * Math.PI], 0.008, undefined, 0.25),
    lod,
    24,
    8,
    0.006,
    (_u, v) => [mix(LEATHER, STRAP, +(Math.floor(v * 7) % 2 === 0)), -1],
    hide,
  );
  const over = plate(
    round(
      downArm(a, b - 0.015),
      ARM_FRAME,
      [0.1, Math.PI - 0.1],
      0.026,
      u => 0.014 * ease(1 - Math.abs(u - 0.5) / 0.14),
      0.25,
    ),
    lod,
    20,
    10,
    0.012,
    (u, v) =>
      v < 0.08 || v > 0.92 || Math.abs(u - 0.5) < 0.05 ? [BRONZE, GILT] : worn(0.08)(u, v),
  );
  const both = [...under, ...over];
  t.solid(both, J.FOREARM_R);
  t.solid(mirrored(both), J.FOREARM_L);
};

/** The greaves and the knees' cops. */
export const greaves = (t: Tailor, lod: number) => {
  const [y0, y1] = GREAVE.y;
  const shin = plate(
    round(
      upright(0.166, 0.01, y0, y1),
      UPRIGHT,
      [-GREAVE.turn, GREAVE.turn],
      GREAVE.off,
      u => 0.018 * ease(1 - Math.abs(u - 0.5) / 0.09),
      0.155,
    ),
    lod,
    26,
    14,
    0.012,
    (u, v) => (v > 0.93 || v < 0.06 || Math.abs(u - 0.5) < 0.018 ? [BRONZE, GILT] : worn()(u, v)),
  );
  t.solid(shin, J.SHIN_R);
  t.solid(mirrored(shin), J.SHIN_L);
  const [k0, k1] = KNEE.y;
  const cop = round(
    upright(0.166, 0.0, k0, k1),
    UPRIGHT,
    [-KNEE.turn, KNEE.turn],
    KNEE.off,
    (u, v) => 0.03 * ease(1 - Math.hypot(u - 0.5, v - 0.5) / 0.45),
    0.155,
  );
  const knee = plate(cop, lod, 14, 9, 0.012, rimmed(0.12));
  spike(knee, cop(0.5, 0.5), [0, 0.1, -1], 0.07, 0.02, lod);
  const half = (s: number): Hold => [
    s > 0 ? J.THIGH_R : J.THIGH_L,
    s > 0 ? J.SHIN_R : J.SHIN_L,
    0.5,
  ];
  t.hang(knee, half(1));
  t.hang(mirrored(knee), half(-1));
};

/** The belt, and the straps and cloths that hang from it. */
export const belt = (t: Tailor, lod: number) => {
  const [y0, y1] = BELT.y;
  const band = round(upright(0, 0, y1, y0), UPRIGHT, [0, 2 * Math.PI], BELT.off);
  const o = plate(band, lod, 40, 5, 0.014, (_u, v) =>
    v < 0.13 || v > 0.87 ? [BRONZE, GILT] : [LEATHER, -1],
  );
  if (lod) {
    for (let i = 1; i < 14; i++) {
      stud(o, band(i / 14, 0.5), 0.016, lod);
    }
  }
  t.solid(o, J.PELVIS);
  /** A hanging strip: its middle's turn round him, half its width there and at its end, its ends' heights. */
  const strip = (a: number, w0: number, w1: number, top: number, low: number, flare: number) => {
    // Hung clear of the widest of the hip under it, not between the thighs.
    const d: Vec3 = [Math.sin(a), 0, -Math.cos(a)];
    const across: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const p = Array.from({ length: 6 }, (_, k): Vec3 =>
      meet(
        body,
        [d[0] * 0.62, top + ((low - top) * k) / 5, d[2] * 0.62],
        d.map(v => -v) as Vec3,
        0.012,
        0.62,
      ),
    ).reduce((q, r) => (Math.hypot(r[0], r[2]) > Math.hypot(q[0], q[2]) ? r : q));
    return (u: number, v: number): Vec3 => {
      const s = (u - 0.5) * 2 * (w0 + (w1 - w0) * v);
      const out = flare * v ** 0.8 - 0.7 * s * s + 0.006 * Math.sin(9 * v + a * 5);
      return [
        p[0] + d[0] * out + across[0] * s,
        top + (low - top) * v,
        p[2] + d[2] * out + across[2] * s,
      ];
    };
  };
  for (const s of [1, -1]) {
    for (let i = 0; i < SKIRT.n; i++) {
      const a = SKIRT.from + ((SKIRT.to - SKIRT.from) * i) / (SKIRT.n - 1);
      const long = SKIRT.long * (0.88 + 0.2 * dice(i, 3));
      const f = strip(s * a, 0.05, 0.056, SKIRT.top, SKIRT.top - long, 0.035 + 0.012 * (i % 2));
      const dark = i % 2 ? LEATHER : STRAP;
      const p = plate(
        f,
        lod,
        3,
        7,
        0.008,
        (_u, v) => (v > 0.84 ? [IRON, FORGED] : v > 0.8 ? [BRONZE, GILT] : [dark, -1]),
        (_u, v) => (v > 0.84 ? [EDGE, FORGED] : [dark, -1]),
        [Math.sin(s * a), 0, -Math.cos(a)],
      );
      // It swings about its root on the belt, a little with the thigh.
      const thigh = s > 0 ? J.THIGH_R : J.THIGH_L;
      t.hang(p, [J.PELVIS, thigh, 0.35 * ease((2.75 - a) / 0.5)], f(0.5, 0), 0);
    }
  }
  const cloth = (back: boolean) => {
    const [top, low] = back ? APRON.back : APRON.y;
    const f = strip(back ? Math.PI : 0, APRON.w[0], APRON.w[1], top, low, back ? 0.05 : 0.07);
    const ragged = (u: number, v: number): Vec3 => {
      const p = f(u, v);
      return [p[0], p[1] - (v > 0.99 ? 0.05 * dice(Math.round(u * 16), 9) : 0), p[2]];
    };
    t.solid(
      plate(
        ragged,
        lod,
        10,
        12,
        0.006,
        (u, v) =>
          v > 0.9
            ? [mix(BLOOD, [0.02, 0.01, 0.01], 0.6), -1]
            : Math.abs(u - 0.5) > 0.4
              ? [BRONZE, GILT]
              : [mix(BLOOD, [0.05, 0.01, 0.01], 0.45 * (0.5 + 0.5 * Math.sin(u * 22))), -1],
        () => [STRAP, -1],
        [0, 0, back ? 1 : -1],
      ),
      J.PELVIS,
    );
  };
  cloth(false);
  cloth(true);
};

/** The harness: two straps across his chest and his back, studded, crossing under the breastbone. */
export const harness = (t: Tailor, lod: number) => {
  const o: number[] = [];
  const lay = (a: number[], b: number[], back: boolean, sag = 0) => {
    const f = strap(a, b, 0.062, back ? 0.012 : 0.014, back, sag);
    o.push(
      ...plate(f, lod, 3, 18, 0.01, (u, v) =>
        Math.abs(u - 0.5) > 0.36
          ? [STRAP, -1]
          : [mix(LEATHER, STRAP, 0.4 * (Math.floor(v * 24) % 2)), -1],
      ),
    );
    for (let i = 1; i < 8 && lod; i++) {
      stud(o, f(0.5, i / 8), 0.01, lod);
    }
  };
  lay([0.27, 2.12], [-0.235, 1.47], false);
  lay([-0.27, 2.12], [0.235, 1.47], false);
  t.cloth(o, holdOf);
};

/** The healed cuts on his chest and flanks, and his kind's round spots, on the near and close levels. */
export const marks = (t: Tailor, lod: number) => {
  if (!lod) {
    return;
  }
  const o: number[] = [];
  for (const [path, w] of CUTS) {
    cut(o, path, w, SCAR);
  }
  t.cloth(o, holdOf);
};
/** The spots over the skin of `m`: where he is broadest from ahead they thin out. */
export const spots = (t: Tailor, m: Net, lod: number) => {
  for (let i = 0; lod && i < m.p.length; i += 2) {
    const [p, n] = [m.p[i], m.n[i]];
    const [x, y] = p;
    if (y < 0.78 || y > 2.25 || furred(p) || (y > 1.36 && y < 1.49 && x < 0.32)) {
      continue;
    }
    const chance = 0.1 * ease(0.35 + n[2] + 0.9 * Math.abs(n[0]) + (y < 1.3 ? 0.4 : 0));
    if (dice(i, 1) > chance * (lod > 2 ? 1 : 2)) {
      continue;
    }
    const side = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const up = cross(n, side);
    const r = 0.006 + 0.012 * dice(i, 2) ** 2;
    const at = (k: number): Vec3 => {
      const a = (k * Math.PI) / 3;
      const q = [0, 1, 2].map(
        c => p[c] + n[c] * 0.012 + r * (side[c] * Math.cos(a) + up[c] * Math.sin(a) * 1.25),
      ) as Vec3;
      return meet(body, q, n.map(v => -v) as Vec3, 0.0025, 0.03);
    };
    const o: number[] = [];
    for (let k = 1; k < 5; k++) {
      for (const q of [at(0), at(k), at(k + 1)]) {
        o.push(...q, ...n, SPOT[0], SPOT[1], -1, SPOT[2]);
      }
    }
    t.solid(o, holdOf(p));
    t.solid(mirrored(o), holdOf([-p[0], p[1], p[2]]));
  }
};
