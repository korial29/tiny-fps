// The casing of Highline's air-conditioning plant (highline/plant.ts): off-white painted sheet
// metal, its sides and its lid. x and y metres from a 4 m tile's corner, y up (concrete.ts).
import { hash } from '../../../shared/maths/hash';
import { put, type Layer } from './concrete';
import { HS } from './ids';
import { clamp } from '../../../shared/maths/clamp';
import { ease } from '../../shape/ease';
import { fbm, lattice, len } from './noise';
import { CASING_PAINT as PAINT, DRAWN_INK, TILE as M } from '../data';
import { INK_RGB, SEAM } from '../../drawn/data';
import { ink, inked, line } from '../../drawn/stroke';

/** Texels a metre of a surface. */
const T = HS / M;

/** The seams of panels pw by ph metres drawn in ink (the user, 2026-12-19), from seed s: the weights, a texel after another. */
const seams = (pw: number, ph: number, s: number) => {
  const k = ink(HS);
  for (let a = 0; a < M; a += pw) {
    line(k, a * T, 0, a * T, HS, SEAM, s + a);
  }
  for (let b = 0; b < M; b += ph) {
    line(k, 0, b * T, HS, b * T, SEAM, s + 10 + b);
  }
  return k.w;
};

/**
 * The texel (i, j) of a sheet-metal surface of panels `pw` by `ph` metres: a dark seam round each
 * panel with a pale lip beside it, a screw every `pitch` metres along the seams, a chalky mottle,
 * an orange peel and grime under each horizontal seam. Returns the colour scale and the height.
 */
const sheet = (pw: number, ph: number, pitch: number, seed: number) => {
  const peel = lattice(256, seed);
  const cloud = fbm(3, 4, seed + 2);
  const streak = lattice(64, seed + 4);
  return (i: number, j: number): [k: number, h: number] => {
    const u = (i + 0.5) / HS;
    const v = (j + 0.5) / HS;
    const x = u * M;
    const y = v * M;
    const fx = x % pw;
    const fy = y % ph;
    const ex = Math.min(fx, pw - fx);
    const ey = Math.min(fy, ph - fy);
    const seam = Math.min(ex, ey);
    // Screws a few centimetres in from the seams, every `pitch` along them.
    const sx = ex - 0.025;
    const sy = ey - 0.025;
    const ax = Math.abs(((y + pitch / 2) % pitch) - pitch / 2);
    const ay = Math.abs(((x + pitch / 2) % pitch) - pitch / 2);
    const screw = Math.min(len(sx, ax), len(sy, ay));
    // Grime hanging from the seam over the panel, in streaks.
    const fall = Math.exp(-(ph - fy) / 0.35) * (0.4 + 0.6 * streak(x * 9, 0) ** 2);
    const p = peel(u * 256, v * 256);
    const m = cloud(u, v);
    const tone = 0.97 + 0.05 * (hash(Math.floor(x / pw), Math.floor(y / ph), seed + 6) - 0.5);
    let k = tone * (0.95 + 0.07 * m) * (0.985 + 0.03 * p) * (1 - 0.12 * fall);
    let h = 0.7 + 0.04 * p;
    if (seam < 0.006) {
      k *= 0.75;
      h = 0.25;
    } else if (seam < 0.016) {
      // The folded lip of the panel: catches the light.
      k *= 1.04;
      h = 0.8;
    }
    if (screw < 0.007) {
      k *= screw > 0.005 ? 0.6 : 0.82;
      h = screw > 0.005 ? 0.6 : 0.85;
    }
    return [k, h];
  };
};

/** The sides: panels 1 m wide by 1 m, screwed every 25 cm. */
export const casing: Layer = (px, o) => {
  const s = sheet(1, 1, 0.25, 211);
  const drawn = seams(1, 1, 231);
  const [ir, ig, ib] = INK_RGB;
  const wk = DRAWN_INK.casing;
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const [k, h] = s(i, j);
      const w = drawn[j * HS + i] * wk;
      put(
        px,
        o,
        j * HS + i,
        inked(PAINT[0] * k, w, ir),
        inked(PAINT[1] * k, w, ig),
        inked(PAINT[2] * k, w, ib),
        h,
      );
    }
  }
};

/**
 * The lid, walked on: panels 1 m by 2 m, screwed every 33 cm; in some a service hatch (a raised
 * frame, a recessed gasket line, two latches), boot scuffs and scratches where runners land.
 */
export const lid: Layer = (px, o) => {
  const s = sheet(1, 2, 1 / 3, 221);
  const wear = fbm(5, 4, 223);
  const scuff = lattice(128, 225);
  const drawn = seams(1, 2, 241);
  const [ir, ig, ib] = INK_RGB;
  const wk = DRAWN_INK.casing;
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      let [k, h] = s(i, j);
      // A hatch of 0.6 by 0.8 m in the middle of one panel in three.
      const [pa, pb] = [Math.floor(x), Math.floor(y / 2)];
      if (hash(pa, pb, 227) < 0.34) {
        const dx = Math.abs((x % 1) - 0.5);
        const dy = Math.abs((y % 2) - 1);
        const d = Math.max(dx / 0.3, dy / 0.4);
        if (d > 0.96 && d < 1.04) {
          k *= 0.55;
          h = 0.35;
        } else if (d >= 1.04 && d < 1.1) {
          k *= 1.03;
          h = 0.78;
        }
        // Two latches on the hatch's near edge.
        const lx = Math.min(Math.abs((x % 1) - 0.3), Math.abs((x % 1) - 0.7));
        if (lx < 0.04 && Math.abs((y % 2) - 0.66) < 0.025) {
          k *= 0.5;
          h = 0.9;
        }
      }
      const w = ease((wear(u, v) - 0.55) / (0.75 - 0.55)) * (0.6 + 0.4 * scuff(u * 128, v * 128));
      k *= 1 - 0.2 * w;
      const d = drawn[j * HS + i] * wk;
      put(
        px,
        o,
        j * HS + i,
        inked(PAINT[0] * k, d, ir),
        inked(PAINT[1] * k, d, ig),
        inked((PAINT[2] - 6 * w) * k, d, ib),
        clamp(h - 0.05 * w),
      );
    }
  }
};
