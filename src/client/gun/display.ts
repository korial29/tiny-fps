// The gun displays: the digits, the counter, the LCD, the scope and the smoke.
import { CHARGE_MAX, NADE_MAX } from '../../shared/constants/guns';
import { glow as lit, tri } from '../flag/flag';
import { cross, dot, place, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { WINDOW } from './pistol';
import { tube } from './loft';
import { DARK } from './paint';
import { axisY } from './railgun';
import { HOUSING_BACK, HOUSING_FOOT, HOUSING_SLOPE } from './rifle';
import { BACK, BACK_N } from './sidearm';
import { SCREEN } from './plasma/body';
import {
  DGAP,
  DH,
  DIGITS,
  DT,
  DW,
  LCD,
  LH,
  LOW_RED,
  LOW_SHOTS,
  LW,
  PIP,
  PIP_AT,
  PIP_GAP,
  PIP_OFF,
  PIP_ON,
  RGAP,
  RH,
  RT,
  RW,
  S0,
  S1,
  SMOKE,
  BIG,
  BIG_AT,
  FRAME,
  GAUGE,
  HEADER,
  SLANT,
  SMALL,
  SMALL_AT,
  WORLD,
} from './data/display';
import { SHOTS, GLYPHS } from '../hunter/data/computer';

// The names importers take from here.
export { DIGITS, LOW_RED, LOW_SHOTS } from './data/display';

/** The rectangle of each segment in a digit `w` wide, `h` tall, its segments `t` thick: across and up from its bottom left corner. */
export const segments = (
  w: number,
  h: number,
  t: number,
): Record<string, [number, number, number, number]> => ({
  a: [0, h - t, w, h],
  b: [w - t, h / 2, w, h],
  c: [w - t, 0, w, h / 2],
  d: [0, 0, w, t],
  e: [0, 0, t, h / 2],
  f: [0, h / 2, t, h],
  g: [0, (h - t) / 2, w, (h + t) / 2],
});
const SEGMENTS = segments(DW, DH, DT);
/** The gap between the charge gauge's cells. */
const GGAP = 0.0012;
const readouts = new Map<number, number[]>();

/** A seven-segment number `text` on a face, its right edge at `x1`, its foot at `y0`, of digits `w` by `h` with segments `t` thick: each segment a bar with pointed ends, leaning SLANT forward. */
const number = (
  put: (a: Vec3, b: Vec3, c: Vec3, rgb: number[]) => void,
  p: (a: number, b: number) => Vec3,
  text: string,
  x1: number,
  y0: number,
  [w, h, t, gap]: number[],
  rgb: number[],
) =>
  [...text].forEach((ch, i) => {
    const x0 = x1 - (text.length - i) * w - (text.length - 1 - i) * gap;
    const q = (x: number, y: number) => p(x0 + x + (y - h / 2) * SLANT, y0 + y);
    const [l, r, m, top, foot] = [t / 2, w - t / 2, h / 2, h - t / 2, t / 2];
    const g = t * 0.22;
    for (const seg of DIGITS[+ch]) {
      // Its middle line, from (u0, v0) to (u1, v1).
      const [u0, v0, u1, v1] = {
        a: [l, top, r, top],
        b: [r, m, r, top],
        c: [r, foot, r, m],
        d: [l, foot, r, foot],
        e: [l, foot, l, m],
        f: [l, m, l, top],
        g: [l, m, r, m],
      }[seg as 'a']!;
      const L = Math.hypot(u1 - u0, v1 - v0);
      const [du, dv] = [(u1 - u0) / L, (v1 - v0) / L];
      const [nu, nv] = [-dv * l, du * l];
      const at = (k: number, s: number) => q(u0 + du * k + nu * s, v0 + dv * k + nv * s);
      const hex = [
        at(g, 0),
        at(g + l, -1),
        at(L - g - l, -1),
        at(L - g, 0),
        at(L - g - l, 1),
        at(g + l, 1),
      ];
      for (const k of [1, 2, 3, 4]) {
        put(hex[0], hex[k], hex[k + 1], rgb);
      }
    }
  });

/**
 * The counter on the gun's screen (the user, 2026-12-15: after a reference picture): the shots in
 * the battery in big digits, the `spare` shots under them in small ones on the right, a thin lit
 * header bar along its top, a thin frame round it, the charge gauge's cells low on the left; cyan,
 * red at LOW_SHOTS or fewer. The plasma pistol's screen is SCREEN (plasma/body.ts); the Hunter's
 * (`glyphs`) is his pistol's back face through BACK, where his signs count his shots.
 */
export const readout = (
  ammo: number,
  level = 0,
  shown = true,
  glyphs = false,
  spare?: number,
): number[] => {
  const n = Math.min(Math.max(Math.floor(ammo), 0), 99);
  const r = glyphs || spare === undefined ? -1 : Math.min(Math.max(Math.floor(spare), 0), 999);
  const key =
    (((n * 8 + Math.min(Math.max(level, 0), CHARGE_MAX)) * 2 + +shown) * 2 + +glyphs) * 1001 +
    r +
    1;
  let out = readouts.get(key);
  if (!out) {
    const v: number[] = (out = []);
    // The face's axes: right, up it and out of it, from its middle (the Hunter's: from BACK).
    const [O, up, N]: Vec3[] = glyphs
      ? [BACK, [0, BACK_N[2], -BACK_N[1]], BACK_N]
      : [SCREEN.at, SCREEN.up, SCREEN.n];
    const at = (a: number, b: number, k: number): Vec3 =>
      [0, 1, 2].map(i => O[i] + (i ? 0 : a) + up[i] * b + N[i] * k) as Vec3;
    /** A triangle on the face, wound to face out of it. */
    const put = (a: Vec3, b: Vec3, c: Vec3, rgb: number[]) =>
      dot(cross(sub(b, a), sub(c, a)), N) < 0 ? tri(v, a, c, b, rgb) : tri(v, a, b, c, rgb);
    /** A quad on the face, `k` out of it. */
    const quad = (q: number[][], k: number, rgb: number[]) => {
      const [a, b, c, d] = q.map(([x, y]) => at(x, y, k));
      put(a, b, c, rgb);
      put(a, c, d, rgb);
    };
    // The Hunter's signs glow his ember, as his wrist computer's.
    const rgb = glyphs ? [1, 0.22, 0.06] : n > LOW_SHOTS ? [0.25, 0.9, 1] : LOW_RED;
    /** The gauge's cells, the lit ones or the dim ones, while it charges. */
    const gauge = (on: boolean) => {
      // The Hunter's lies in his screen's window, under his signs; the plasma pistol's low on the left.
      const [x0, x1, g0, g1] = glyphs
        ? [-DW - DGAP / 2, DW + DGAP / 2, WINDOW[2] - 0.0145, WINDOW[2] - 0.0115]
        : GAUGE;
      const w = (x1 - x0 - (CHARGE_MAX - 1) * GGAP) / CHARGE_MAX;
      for (let c = 0; level > 0 && c < CHARGE_MAX; c++) {
        if (c < level === on) {
          const x = x0 + c * (w + GGAP);
          const tone = !on
            ? glyphs
              ? [0.12, 0.03, 0.01]
              : [0.04, 0.12, 0.16]
            : level >= CHARGE_MAX
              ? [1.3, 0.6, 0.15]
              : glyphs
                ? [1, 0.22, 0.06]
                : [0.25, 0.9, 1];
          quad(
            [
              [x, g0],
              [x + w, g0],
              [x + w, g1],
              [x, g1],
            ],
            glyphs ? 0.0027 : 0.0008,
            tone,
          );
        }
      }
    };
    gauge(false);
    const from = v.length;
    if (glyphs && shown) {
      // The Hunter's pistol counts in the signs of his wrist computer (computer.ts, the user,
      // 2026-11-26): four cells across the screen, two dashes a shot, lit from the left; the
      // battery's GUN_MAG is the computer's HUNTER_CELLS. The dark dashes are drawn too, dim.
      const [cw, cg] = [0.015, 0.0025];
      const x0 = -(4 * cw + 3 * cg) / 2;
      const y0 = WINDOW[2] - cw / 2 + 0.004;
      let left = n;
      GLYPHS.forEach((glyph, g) => {
        const on = 2 * Math.min(SHOTS[g], left);
        left -= on / 2;
        glyph.forEach(([right, up, a], i) => {
          const [c, s] = [0.1 * cw * Math.cos(a), 0.1 * cw * Math.sin(a)];
          const [w, h] = [0.05 * cw * -Math.sin(a), 0.05 * cw * Math.cos(a)];
          const [x, y] = [x0 + g * (cw + cg) + right * cw, y0 + up * cw];
          const p = (dx: number, dy: number) => at(x + dx, y + dy, 0.0027);
          const tone = i < on ? rgb : rgb.map(k => k * 0.12);
          tri(v, p(-c - w, -s - h), p(c - w, s - h), p(c + w, s + h), tone);
          tri(v, p(-c - w, -s - h), p(c + w, s + h), p(-c + w, -s + h), tone);
        });
      });
    }
    if (shown && !glyphs) {
      const p = (a: number, b: number) => at(a, b, 0.0008);
      // The shots in the battery, big; the spare ones under them, small, right-aligned.
      number(put, p, `${n}`, BIG_AT[0], BIG_AT[1], BIG, rgb);
      if (r >= 0) {
        number(put, p, `${r}`, SMALL_AT[0], SMALL_AT[1], SMALL, rgb);
      }
      // The header bar along the top, its ends bent down; the thin frame, its corners cut.
      const [hx, hy, hh, hd] = HEADER;
      quad(
        [
          [-hx, hy],
          [hx, hy],
          [hx, hy + hh],
          [-hx, hy + hh],
        ],
        0.0008,
        rgb,
      );
      for (const s of [-1, 1]) {
        quad(
          [
            [s * hx, hy],
            [s * (hx + hd), hy - hd],
            [s * (hx + hd + hh), hy - hd],
            [s * (hx + hh), hy],
          ],
          0.0008,
          rgb,
        );
      }
      const [fw, fh] = [SCREEN.half[0] - FRAME[0], SCREEN.half[1] - FRAME[0]];
      const [t, c] = [FRAME[1], FRAME[2]];
      /** The frame's outline `d` in from its edge, round from the right of its top right corner. */
      const outline = (d: number) => {
        const [x, y, e] = [fw - d, fh - d, c - d * 0.414];
        return [
          [x, y - e],
          [x - e, y],
          [e - x, y],
          [-x, y - e],
          [-x, e - y],
          [e - x, -y],
          [x - e, -y],
          [x, e - y],
        ];
      };
      const [o, i] = [outline(0), outline(t)];
      const dim = rgb.map(k => k * FRAME[3]);
      for (let k = 0; k < 8; k++) {
        const j = (k + 1) % 8;
        quad([o[k], o[j], i[j], i[k]], 0.0006, dim);
      }
    }
    // The lit cells glow with the digits.
    if (shown) {
      gauge(true);
    }
    lit(v, from, 1);
    readouts.set(key, out);
  }
  return out;
};

const lcds = new Map<number, number[]>();
const LN = unit([0, 0.25, 1]);
const LR = unit([LN[2], 0, -LN[0]]);
const LU: Vec3 = [LN[1] * LR[2], LN[2] * LR[0] - LN[0] * LR[2], -LN[1] * LR[0]];

/**
 * The rail gun's counter, a small LCD out of the left of its receiver turned to the player, in model space
 * (the user, 2026-11-08: like the screen on the back of a digital camera), in a dark case: neon like
 * the others' (the user, 2026-11-08), two glowing violet digits on a dark screen framed in a line of
 * their colour, red at 5 or less. It counts as the HUD does (charge()): a full capsule is 33.
 */
export const lcd = (ammo: number): number[] => {
  const n = Math.min(Math.max(Math.floor(ammo), 0), 99);
  let v = lcds.get(n);
  if (!v) {
    const out: number[] = (v = []);
    /** A point on the screen, `a` right and `b` up from its middle, `d` out of it. */
    const p = (a: number, b: number, d = 0): Vec3 =>
      [0, 1, 2].map(i => LCD[i] + LR[i] * a + LU[i] * b + LN[i] * d) as Vec3;
    const quad = (a0: number, b0: number, a1: number, b1: number, d: number, rgb: number[]) => {
      tri(out, p(a0, b0, d), p(a1, b0, d), p(a1, b1, d), rgb);
      tri(out, p(a0, b0, d), p(a1, b1, d), p(a0, b1, d), rgb);
    };
    /** A dark box across the screen's plane, from `d0` behind to `d1` in front. */
    const box = (a0: number, b0: number, a1: number, b1: number, d0: number, d1: number) => {
      quad(a0, b0, a1, b1, d1, DARK);
      quad(a1, b0, a0, b1, d0, DARK);
      for (const [x0, y0, x1, y1] of [
        [a0, b1, a0, b0],
        [a1, b0, a1, b1],
        [a0, b0, a1, b0],
        [a1, b1, a0, b1],
      ]) {
        tri(out, p(x0, y0, d0), p(x1, y1, d0), p(x1, y1, d1), DARK);
        tri(out, p(x0, y0, d0), p(x1, y1, d1), p(x0, y0, d1), DARK);
      }
    };
    box(-LW - 0.003, -LH - 0.003, LW + 0.003, LH + 0.003, -0.016, 0.0004);
    quad(-LW, -LH, LW, LH, 0.0008, DARK);
    const from = out.length;
    // Red under a sixth of a capsule (33 full): the HUD's count.
    const rgb = n > 5 ? [0.7, 0.45, 1.1] : [1.2, 0.3, 0.12];
    // The frame, a band just inside the screen's edge.
    const f = 0.0012;
    quad(-LW, -LH, LW, f - LH, 0.0014, rgb);
    quad(-LW, LH - f, LW, LH, 0.0014, rgb);
    quad(-LW, f - LH, f - LW, LH - f, 0.0014, rgb);
    quad(LW - f, f - LH, LW, LH - f, 0.0014, rgb);
    // The digits, scaled from the pistol's: 1.6 cm tall.
    const k = (2 * LH * 0.6) / DH;
    [...`${n}`.padStart(2, '0')].forEach((ch, i) => {
      const a0 = -(DW + DGAP / 2) * k + i * (DW + DGAP) * k;
      for (const seg of DIGITS[+ch]) {
        const [x0, y0, x1, y1] = SEGMENTS[seg];
        quad(a0 + x0 * k, (y0 - DH / 2) * k, a0 + x1 * k, (y1 - DH / 2) * k, 0.0014, rgb);
      }
    });
    lit(out, from, 1);
    lcds.set(n, out);
  }
  return v;
};

const scopes = new Map<number, number[]>();
const SC: Vec3 = [
  0,
  (S0 + S1) / 2,
  -(HOUSING_BACK + HOUSING_SLOPE * ((S0 + S1) / 2 - HOUSING_FOOT)),
];
const SU = unit([0, 1, -HOUSING_SLOPE]);
const SN: Vec3 = [0, -SU[2], SU[1]];
const [SH, SB, ST] = [(S1 - S0) / 2 / SU[1], 0.019, 0.0145];
const RSEG = segments(RW, RH, RT);

/**
 * The laser rifle's counter (`n` rounds in its cell), in model space: a trapezoid screen, narrow at
 * the top, set in the sloped back of the housing and turned to the eye, ringed in a line of the
 * digits' colour (cyan, red at 7 or fewer), with the two digits once `shown`; under them, when
 * `nades` is given, NADE_MAX orange pips for the launcher's grenades, dim for the spent ones (the
 * user, 2026-11-10). All glow but the dark screen.
 */
export const scope = (n: number, shown = true, nades?: number): number[] => {
  n = Math.min(Math.max(Math.floor(n), 0), 99);
  const g = nades === undefined ? -1 : Math.min(Math.max(Math.floor(nades), 0), NADE_MAX);
  const key = (n * 2 + +shown) * (NADE_MAX + 2) + g + 1;
  let v = scopes.get(key);
  if (!v) {
    const out: number[] = (v = []);
    /** A point `a` right of the middle, `b` up the screen, `d` out of it. */
    const p = (a: number, b: number, d: number): Vec3 =>
      [0, 1, 2].map(i => SC[i] + (i ? 0 : a) + SU[i] * b + SN[i] * d) as Vec3;
    /** Half the width at `b` up the screen, `k` times it. */
    const half = (b: number, k = 1) => k * (SB + ((ST - SB) * (b + SH)) / (2 * SH));
    const quad = (a0: number, b0: number, a1: number, b1: number, d: number, rgb: number[]) => {
      tri(out, p(a0, b0, d), p(a1, b0, d), p(a1, b1, d), rgb);
      tri(out, p(a0, b0, d), p(a1, b1, d), p(a0, b1, d), rgb);
    };
    // The dark screen, its corners on the trapezoid.
    const [h, t] = [half(-SH), half(SH)];
    tri(out, p(-h, -SH, 0.004), p(h, -SH, 0.004), p(t, SH, 0.004), DARK);
    tri(out, p(-h, -SH, 0.004), p(t, SH, 0.004), p(-t, SH, 0.004), DARK);
    const from = out.length;
    const rgb = n > 7 ? [0.25, 0.75, 1.05] : [1.2, 0.3, 0.12];
    // The ring: each side a thin band.
    const ring = 0.0014;
    for (const s of [-1, 1]) {
      const [x0, x1] = [s * half(-SH), s * half(SH)];
      tri(
        out,
        p(x0, -SH, 0.0045),
        p(x0 - s * ring, -SH, 0.0045),
        p(x1 - s * ring, SH, 0.0045),
        rgb,
      );
      tri(out, p(x0, -SH, 0.0045), p(x1 - s * ring, SH, 0.0045), p(x1, SH, 0.0045), rgb);
      quad(
        -half(s * SH),
        s * SH - (s > 0 ? ring : 0),
        half(s * SH),
        s * SH + (s < 0 ? ring : 0),
        0.0045,
        rgb,
      );
    }
    if (shown) {
      // Two digits in the middle of the screen, well clear of its ring.
      [...`${n}`.padStart(2, '0')].forEach((ch, i) => {
        const a0 = -RW - RGAP / 2 + i * (RW + RGAP);
        for (const seg of DIGITS[+ch]) {
          const [x0, y0, x1, y1] = RSEG[seg];
          quad(a0 + x0, y0 - RH / 2, a0 + x1, y1 - RH / 2, 0.005, rgb);
        }
      });
      // The grenades: a row of square pips between the digits and the ring's foot.
      for (let j = 0; j < (g < 0 ? 0 : NADE_MAX); j++) {
        const a = (j - (NADE_MAX - 1) / 2) * PIP_GAP;
        const c = j < g ? PIP_ON : PIP_OFF;
        quad(a - PIP / 2, PIP_AT - PIP / 2, a + PIP / 2, PIP_AT + PIP / 2, 0.005, c);
      }
    }
    lit(out, from, 1);
    scopes.set(key, out);
  }
  return v;
};

/** A puff of smoke, built once: a ball of radius 1, light grey smoke (layer -3: see-through, soft where seen edge-on), its opacity in green. */
const PUFF: number[] = [];
tube(
  PUFF,
  [
    [-1, 0, 0, 0],
    [-0.7, 0, 0.71, 0.71],
    [0, 0, 1, 1],
    [0.7, 0, 0.71, 0.71],
    [1, 0, 0, 0],
  ],
  8,
  () => [0.3, 0.95, -3, 0.32],
);
export const smoke = (out: Out, at: Vec3, [r, u, f]: Vec3[], k: number, t: number) => {
  for (let i = 0; i < SMOKE; i++) {
    const p = (t * 0.7 + i / SMOKE) % 1;
    const g = 0.3 + 0.12 * ((i * 0.618) % 1);
    const m: Vec3 = [0, axisY(g) + 0.02, -g];
    const side = Math.sin(i * 2.4) * 0.07 * p;
    const c = [0, 1, 2].map(
      j => at[j] + k * (r[j] * (m[0] + side) + u[j] * m[1] - f[j] * m[2]) + (j == 1 ? 0.3 * p : 0),
    ) as Vec3;
    place(out, PUFF, c, WORLD, [0, 0, 0], k * (0.015 + 0.07 * p), [1, (1 - p) ** 1.2, 1]);
  }
};
