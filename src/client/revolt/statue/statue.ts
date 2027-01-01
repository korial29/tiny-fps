// The statue pulled off its drum: the faction's fighter (model.ts) broken at the shins, which still stand up there
// in their irons, himself lying beside the basin and his weapon's end or his arm on the other side of it. What a
// body meets of it is shared/revolt/data.ts's FALLEN, one for the three of them.
import { BASIN, FALLEN, PLINTH } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { rod } from '../../yard/kit';
import { DULL, blend, clamp01, mottle, paint, pose } from '../kit';
import type { Dye, Rgb, Site, To } from '../kit';
import { cable } from '../props';
import { stones } from '../street/riot';
import { broken } from './cut';
import type { Part } from './cut';
import { LEVELS, PATINA, SHIN, SUNK, figureOf } from './data';
import type { Figure } from './data';
import { laidOut, onto, turnedTo } from './lay';
import { modelOf } from './model';
import { bed, heaved, splinters } from './paving';

const BRONZE: Rgb = [0.3, 0.19, 0.085];
const GREEN: Rgb = [0.15, 0.3, 0.235];
const RAW: Rgb = [0.5, 0.32, 0.14];
const DARK: Rgb = [0.014, 0.011, 0.009];
const IRON: Rgb = [0.16, 0.07, 0.035];

/** Rubbed bright where it stands out, green where the rain stayed while he stood; `tone`, what the fighter's own colours leave of light and dark. */
const bronze = (p: Vec3, up: number, tone: number): Rgb => {
  const run = mottle([p[0] * 3, p[1] * 0.45, p[2] * 3], 0.5, 47);
  const t = clamp01(mottle(p, 0.4, 41) * 1.5 - 0.72 + 0.55 * Math.max(0, up) + 0.5 * (run - 0.4));
  const k = (1.25 + 0.7 * mottle(p, 0.09, 43)) * tone;
  const c = blend(BRONZE, GREEN, t);
  return [c[0] * k, c[1] * k, c[2] * k];
};

/** Writes `part` in place by `to`, `k` metres a metre of him: one bronze over skin, cloth, visor and weapon. */
const cast = (out: number[], part: Part, k: number, to: To) => {
  const o = to([0, 0, 0]);
  const place = (v: number[], i: number): [Vec3, Vec3, Vec3] => {
    const p: Vec3 = [v[i] * k, v[i + 1] * k, v[i + 2] * k];
    const e = to([v[i + 3], v[i + 4], v[i + 5]]);
    return [p, to(p), [e[0] - o[0], e[1] - o[1], e[2] - o[2]]];
  };
  const { skin, rim, dark } = part;
  for (let i = 0; i < skin.length; i += STRIDE) {
    const [own, p, n] = place(skin, i);
    // Light (-2) is no colour: an eye or a lamp cast in metal like the rest.
    const lum = skin[i + 8] <= -2 ? 0.5 : (skin[i + 6] + 2 * skin[i + 7] + skin[i + 9]) / 4;
    const c = bronze(own, skin[i + 4], 0.72 + 0.62 * Math.sqrt(clamp01(lum)));
    out.push(...p, ...n, c[0], c[1], PATINA, c[2]);
  }
  for (const [v, rgb, layer] of [
    [rim, RAW, PATINA],
    [dark, DARK, DULL],
  ] as const) {
    for (let i = 0; i < v.length; i += 6) {
      const [own, p, n] = place(v, i);
      const m = layer === DULL ? 1 : 0.6 + 0.8 * mottle(own, 0.05, 53);
      out.push(...p, ...n, rgb[0] * m, rgb[1] * m, layer, rgb[2] * m);
    }
  }
};

/** The irons that held him: they come out of a break, bent the way he went. */
const irons = (s: Site, hearts: Vec3[], k: number, to: To, way: number, seed: number) => {
  const iron = paint(s.out, IRON);
  for (const [i, h] of hearts.entries()) {
    for (const e of [-1, 1]) {
      const a = mottle([i * 3, e, seed], 0.7, 5) * 6;
      const at = (up: number, lean: number): Vec3 =>
        to([
          (h[0] + 0.018 * Math.cos(a) * e) * k + lean,
          h[1] * k + up * way,
          (h[2] + 0.018 * Math.sin(a) * e) * k + lean * 0.3 * e,
        ]);
      const l = 0.22 + 0.2 * mottle([e, i * 2, seed], 0.9, 7);
      const line = [at(-0.35, 0), at(0.02, 0), at(l, 0.07), at(l * 1.5, 0.24 + 0.1 * e)];
      for (let j = 1; j < line.length; j++) {
        rod(iron, line[j - 1], line[j], 0.026, s.coarse ? 4 : 7);
      }
    }
  }
};

/** One break a leg: the widest, then the widest beside it. */
const legs = (hearts: Vec3[]): Vec3[] => {
  const [a] = hearts;
  const b = hearts.find(h => h[0] * a[0] < 0);
  return b ? [a, b] : [a];
};

/**
 * All there is of him, by step: the same pieces at the same places near and from afar; as what the shadow maps
 * see of him, himself alone.
 */
export function* statue(
  s: Site,
  role?: number,
  as: keyof typeof LEVELS = s.coarse ? 'far' : 'near',
): Generator<undefined, void, undefined> {
  const f: Figure = figureOf(role);
  const { k } = f;
  const v = modelOf(f, LEVELS[as]);
  yield;
  const [rest, feet] = broken(v, { at: [0, SHIN, 0], n: [0, -1, 0] });
  const shins = legs(feet.hearts);
  yield;
  const [body, limb] = broken(rest.skin, f.limb);
  body.rim.push(...rest.rim);
  body.dark.push(...rest.dark);
  yield;
  // On the drum he faces the south street, as he did.
  const mid = [0, 2].map(c => (shins[0][c] + shins[1][c]) / 2);
  const up = pose([BASIN.x + mid[0] * k, PLINTH.top - 0.02, BASIN.z + mid[1] * k], Math.PI);
  cast(s.out, feet, k, up);
  irons(s, shins, k, up, 1, 3);
  yield;
  const lie = laidOut(body, f, SUNK);
  cast(s.out, body, k, lie);
  irons(s, shins, k, lie, -1, 8);
  const off = onto(limb, turnedTo(f.limb.n, f.piece.roll), f.piece, k, SUNK * 0.6);
  cast(s.out, limb, k, off);
  yield;
  if (as === 'shade') {
    return;
  }
  // The ropes they pulled him down with, still round him.
  const [x0, , , , z0, z1] = FALLEN[0];
  const x1 = FALLEN[1][1];
  const all: Box = [x0, x1, 0, 0, z0, z1];
  cable(s, [x1 - 0.5, 0.05, z1 - 0.3], [x1 + 2, 0, z1 - 0.6], 41, true, 0.026);
  cable(s, [x0 + 0.9, 0.05, z1 - 0.2], [x0 - 1, 0, z1 + 1.6], 44, true, 0.026);
  bed(s, all, 21);
  bed(s, FALLEN[3], 22);
  heaved(s, all, 11);
  heaved(s, FALLEN[3], 12);
  const skin: Dye = (p, n) => bronze(p, n[1], 1.1);
  splinters(s, all, 14, 5, skin, RAW);
  splinters(s, FALLEN[3], 6, 6, skin, RAW);
  stones(s, x0 - 0.3, x1 + 0.6, z0 - 0.8, z1 + 0.9, 34, 314, () => 0);
}
