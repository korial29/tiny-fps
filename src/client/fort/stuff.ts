// What the fort's pieces are made of: inks of the yard's kit (yard/kit.ts) over the fort's tints
// (shared/fort/tints.ts), and small chances drawn from a place, the same at each load.
import { TINT } from '../../shared/fort/tints';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { lightOf } from '../shape/textured';
import type { Ink } from '../yard/kit';

export type Tint = keyof typeof TINT;

/** Smooth painted sheet metal: a coat without a seam. TEX.PAINT's joints read as masonry on anything large (the user, 2026-12-28: "stone bricks"). */
export const COAT = TEX.WALL;

/** Each tint's own texture. */
const CLOTH: Record<Tint, number> = {
  wall: TEX.CONCRETE,
  bunker: TEX.CONCRETE,
  brick: TEX.BRICK,
  render: TEX.CONCRETE,
  iron: TEX.METAL,
  yard: TEX.STONE,
  earth: TEX.STONE,
  rock: TEX.ROCK,
  olive: TEX.PAINT,
  rust: COAT,
  sack: TEX.FABRIC,
  wood: TEX.WOOD,
  soot: TEX.PAINT,
  room: TEX.WOOD,
};

export interface Stuff {
  /** An ink of the tint at `light` (0 to 2, 1 its own). */
  of: (t: Tint, light?: number, tex?: number, to?: (p: Vec3) => Vec3) => Ink;
}

export const stuffOf = (out: number[], pal: Vec3[]): Stuff => ({
  // lightOf() packs a light of 1.
  of: (t, light = 1, tex = CLOTH[t], to) => ({
    out,
    tex,
    w: lightOf(pal, TINT[t]) - 1 + Math.min(light, 1.99),
    to,
  }),
});

/** A chance from 0 to 1 of a place and a number. */
export const chance = (x: number, z: number, k = 0): number => {
  const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
