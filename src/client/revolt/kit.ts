// What the insurgent city's pieces are made of: inks of the yard's kit (yard/kit.ts) in the map's tints, in
// plain colours (which a lamp lights as they are, where a tint only colours the daylight) and in light.
import type { TINT } from '../../shared/revolt/tints';
import { TINT as TINTS } from '../../shared/revolt/tints';
import { noise } from '../../shared/maths/noise';
import { GLOSS, SHINE } from '../mesh';
import type { Vec3 } from '../mesh';
import { chance } from '../fort/stuff';
import { lightOf } from '../shape/textured';
import type { Ink } from '../yard/kit';
import type { Sign } from './wet/signs';

export type Rgb = readonly [number, number, number];
export type To = (p: Vec3) => Vec3;
/** A colour, or one for each place. */
export type Dye = Rgb | ((p: Vec3, n: Vec3) => Rgb);

/** The layers of a plain colour (mesh.ts): dull, lacquered, polished metal, light. */
export const DULL = -1;
export const LACQUER = GLOSS;
export const CHROME = SHINE;
export const LIGHT = -2;

/** An ink whose vertices take a colour where the kit writes a texture's place. */
export const paint = (out: number[], dye: Dye, layer: number = DULL, to?: To): Ink => {
  const push = (...v: number[]) => {
    const [r, g, b] = typeof dye === 'function' ? dye([v[0], v[1], v[2]], [v[3], v[4], v[5]]) : dye;
    return out.push(v[0], v[1], v[2], v[3], v[4], v[5], r, g, layer, b);
  };
  return { out: { push } as unknown as number[], tex: layer, w: 0, to };
};
/** The ink of a hole: nothing is drawn. */
export const NOTHING: Ink = { out: { push: () => 0 } as unknown as number[], tex: 0, w: 0 };

/** Where the city's pieces go, and its palette. */
export interface Site {
  out: number[];
  /** An ink of the texture `tex` in the tint `t`, at `light` (0 to 2) of its daylight. */
  of: (tex: number, t: keyof typeof TINT, light?: number, to?: To) => Ink;
  /** What is built for afar: the same pieces at the same places, the small ones left out and the round ones in few sides. */
  coarse?: boolean;
  /** The lit neon signs, kept as they are built (wet/signs.ts). */
  signs?: Sign[];
}
export const siteOf = (out: number[], pal: Vec3[], signs?: Sign[], coarse = false): Site => ({
  out,
  coarse,
  signs,
  of: (tex, t, light = 1, to) => ({
    out,
    tex,
    w: lightOf(pal, TINTS[t]) - 1 + Math.min(light, 1.99),
    to,
  }),
});

export const scale = ([r, g, b]: Rgb, k: number): Rgb => [r * k, g * k, b * k];
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** A slow noise from 0 to 1 of a place, `per` metres a lump. */
export const mottle = ([x, y, z]: Vec3, per = 1, seed = 1) =>
  (noise(x / per + 311, z / per + 97 + y / per, seed, 1024) +
    noise(y / per + 57 + x / per, z / per + 211, seed + 9, 1024)) /
  2;

/** A frame at `at` turned by `yaw`, then leant: `roll` about its z and `pitch` about its x, as a player's (its -z looks where he would). */
export const pose = ([x, y, z]: Vec3, yaw = 0, roll = 0, pitch = 0, k = 1): To => {
  const [sy, cy, sr, cr, sp, cp] = [
    Math.sin(yaw),
    Math.cos(yaw),
    Math.sin(roll),
    Math.cos(roll),
    Math.sin(pitch),
    Math.cos(pitch),
  ];
  return ([a, b, c]) => {
    const [x1, y1] = [k * (a * cr - b * sr), k * (a * sr + b * cr)];
    const [y2, z2] = [y1 * cp - k * c * sp, y1 * sp + k * c * cp];
    return [x + x1 * cy + z2 * sy, y + y2, z - x1 * sy + z2 * cy];
  };
};
/** `f` in the frame `to`. */
export const within =
  (to: To, f: To): To =>
  p =>
    to(f(p));

/** Chances in a row, always the same for a seed. */
export const dice = (seed: number) => {
  let k = 0;
  const next = (a = 0, b = 1) => a + (b - a) * chance(seed * 1.37 + 0.11, seed * 0.73, ++k);
  return next;
};
export type Dice = ReturnType<typeof dice>;
