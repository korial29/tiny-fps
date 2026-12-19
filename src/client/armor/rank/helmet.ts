// The combat helmet a ranked marine wears from the rank of ARMOR_STEPS' 'helmet' (the user,
// 2026-12-17; redrawn 2026-12-19 after his film still and CAD views): a tall dome in the team's
// colour on a wide grey band, the band's foot jutting out as a squared brim over the brow and
// running down behind the ear guards; vents on its front and a vent block at the back; the ear
// guards, ear cups and cheek frame in guard.ts. Built once per level of detail and colour in the
// head joint's frame (metres, -z the front) with the helmet kit's sheets (helmet/maths.ts), then
// placed where the head is.
import { GLOSS, aim, cross, place, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Out } from '../../verts';
import { loft, quad, sheet } from '../../helmet/maths';
import type { Spot } from '../../helmet/maths';
import { ease, span } from '../../shape/ease';
import { pow } from '../../shape/vec';
import {
  BACK_VENT,
  BAND,
  BAND_COLOR,
  BRIM,
  HELMET,
  HELMET_DETAIL,
  LINER,
  RIBS,
  SHELL_SHADE,
  SLIT,
  VENTS,
} from './data';
import { TOP, edgeAt, fold, frame, off, seamAt, shellAt } from './shell';
import { guards } from './guard';

/** How far the brim juts out at the turn `a`: all of BRIM.out across the brow, none past the temple. */
export const brimAt = (a: number) =>
  BRIM.out * (1 - ease(span(fold(a), BRIM.turn[0], BRIM.turn[1])));

/**
 * The band's section at the turn `a`, from the liner inside down to the edge, out under the brim,
 * up its lip and the band's face to the seam, and in over the dome: [out of the dome, height].
 */
const profile = (a: number): [number, number][] => {
  const y = edgeAt(a);
  const s = seamAt(a);
  const b = brimAt(a);
  const { out, thick, liner, bevel } = BAND;
  const lip = y + BRIM.h;
  return [
    [-thick - 0.001, y + liner],
    [-thick, y],
    [out + b - bevel, y],
    [out + b, y + bevel],
    [out + b, lip - bevel],
    [out + b - bevel, lip],
    [out, lip + (BRIM.rise * b) / BRIM.out],
    [out, s - bevel],
    [out - bevel, s],
    [-0.001, s],
  ];
};

/** The band's rings, one per point of its section, each round the head at `turns`. */
const bandRings = (turns: number[]): Spot[][] => {
  const h = 1e-4;
  const at = (a: number, k: number) => {
    const [d, y] = profile(a)[k];
    return off(a, y, d);
  };
  const last = profile(0).length - 1;
  return profile(0).map((_, k) =>
    turns.map((a): Spot => {
      const ta = sub(at(a + h, k), at(a - h, k));
      const tp = sub(at(a, Math.min(k + 1, last)), at(a, Math.max(k - 1, 0)));
      return [at(a, k), unit(cross(tp, ta))];
    }),
  );
};

/** The slits of the vents on the band's front: two columns of three groups of three. */
const vents = (out: number[]) => {
  const d = BAND.out + 0.0004;
  const y0 = edgeAt(0) + BRIM.h + BRIM.rise + VENTS.over;
  for (const c of [-VENTS.col, VENTS.col]) {
    for (let g = 0; g < 3; g++) {
      for (let k = 0; k < 3; k++) {
        const y = y0 + g * VENTS.group + k * VENTS.pitch;
        const [a0, a1] = [c - VENTS.half, c + VENTS.half];
        const q = [
          off(a0, y, d),
          off(a1, y, d),
          off(a1, y + VENTS.slit, d),
          off(a0, y + VENTS.slit, d),
        ];
        quad(out, q, frame(c, y)[0], SLIT);
      }
    }
  }
};

/** The vent block on the back of the band, a rounded box along it; its slits close up. */
const backVent = (out: number[], n: number, slits: boolean) => {
  const { half, h, under, out: o, slit } = BACK_VENT;
  const yc = seamAt(Math.PI) - under - h / 2;
  const turnOf = (s: number) => Math.PI + half * (2 * s - 1);
  const at = (t: number, s: number): Vec3 => {
    const th = 2 * Math.PI * t;
    const d = BAND.out - 0.002 + (o + 0.002) * (0.5 + 0.5 * pow(Math.cos(th), 0.4));
    return off(turnOf(s), yc + (h / 2) * pow(Math.sin(th), 0.4), d);
  };
  const along = Array.from({ length: n + 1 }, (_, i) => i / n);
  const mid = (s: number) => off(turnOf(s), yc, BAND.out);
  loft(at, mid, 6, along, [mid(0), mid(1)], BAND_COLOR, out);
  if (!slits) {
    return;
  }
  for (const c of [-slit.at, slit.at]) {
    for (let k = 0; k < slit.n; k++) {
      const y = yc - h / 2 + slit.over + k * slit.pitch;
      const a = Math.PI + c;
      const d = BAND.out + o + 0.0004;
      const q = [
        off(a - slit.half, y, d),
        off(a + slit.half, y, d),
        off(a + slit.half, y + slit.h, d),
        off(a - slit.half, y + slit.h, d),
      ];
      quad(out, q, frame(a, y)[0], SLIT);
    }
  }
};

/** The three upright ribs on the back of the band, between the guard and the vent block (close only). */
const ribs = (out: number[]) => {
  const { at, w, out: o, from, to } = RIBS;
  for (const c of [-at, 0, at]) {
    const a = Math.PI + c;
    const f = (t: number, s: number): Vec3 => {
      const th = 2 * Math.PI * t;
      const y = from + (to - from) * s;
      const d = BAND.out - 0.001 + (o + 0.001) * (0.5 + 0.5 * Math.cos(th));
      return off(a + (w * Math.sin(th)) / HELMET.r[2], y, d);
    };
    const mid = (s: number) => off(a, from + (to - from) * s, BAND.out);
    loft(f, mid, 6, [0, 0.5, 1], [mid(0), mid(1)], BAND_COLOR, out);
  }
};

const built = new Map<string, number[]>();

/**
 * The helmet at level of detail `lod` in the head's frame, its dome in `rgb`, its cheek frame
 * fitted to the build `build` (0 the man, 1 the woman).
 */
export const combatHelmet = (rgb: number[], lod: number, build = 0): number[] => {
  const level = Math.min(Math.max(lod, 0), 2);
  const key = `${level} ${rgb} ${build ? 1 : 0}`;
  const had = built.get(key);
  if (had) {
    return had;
  }
  const D = HELMET_DETAIL[level];
  const turns = Array.from({ length: D.round }, (_, i) => (i / D.round) * 2 * Math.PI);
  const out: number[] = [];
  const rings = bandRings(turns);
  if (D.liner) {
    sheet(rings.slice(0, 2), LINER, -1, out);
  }
  // Far off, the brim's lip and the bevels are left out: the band's foot runs straight up from the edge.
  sheet(D.fine ? rings.slice(1) : [rings[1], rings[2], rings[7], rings[9]], BAND_COLOR, -1, out);
  // The dome from inside the band's top up to the crown, its rows closer near the top.
  const rows = Array.from({ length: D.up }, (_, k) =>
    turns.map((a): Spot => {
      const y0 = seamAt(a) - 0.002;
      const y = y0 + (TOP - y0) * Math.sin(((k / D.up) * Math.PI) / 2);
      return [shellAt(a, y), frame(a, y)[0]];
    }),
  );
  const crown: Spot = [
    [HELMET.c[0], TOP, HELMET.c[2]],
    [0, 1, 0],
  ];
  sheet(
    [...rows, [crown]],
    rgb.map(v => v * SHELL_SHADE),
    GLOSS,
    out,
  );
  if (D.fine) {
    backVent(out, Math.ceil(D.along / 2), D.slits);
  }
  if (D.slits) {
    vents(out);
    ribs(out);
  }
  guards(out, D, build);
  built.set(key, out);
  return out;
};

/** Appends the combat helmet on the head joint at `at` turned by `q`, its dome in `rgb`, fitted to `build`. */
export const helmetOn = (out: Out, at: Vec3, q: Quat, rgb: number[], lod: number, build = 0) => {
  const [r, u, f] = aim([0, 0, -1], [1, 0, 0]);
  place(out, combatHelmet(rgb, lod, build), at, [turn(q, r), turn(q, u), turn(q, f)], [0, 0, 0], 1);
};
