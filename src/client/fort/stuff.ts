// What the fort's pieces are made of: inks of the yard's kit (yard/kit.ts) over the fort's tints
// (shared/fort/tints.ts), and small chances drawn from a place, the same at each load.
import { TINT } from '../../shared/fort/tints';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { lightOf } from '../shape/textured';
import type { Ink } from '../yard/kit';
import { TERRAN } from './dress/types';
import type { Dress, Part } from './dress/types';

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
  /** The faction's dress of the fort (dress/). */
  dress: Dress;
  /** An ink of the dress's own tint, after TINT's: the one place the shader's sixteen leave. */
  own: (light: number, tex: number, to?: (p: Vec3) => Vec3) => Ink;
  /** The ink of a small piece: the dress's for it, else `of`'s. */
  part: (p: Part, t: Tint, light: number, tex?: number, to?: (p: Vec3) => Vec3) => Ink;
  /** An ink of the tint at `light` (0 to 2, 1 its own). */
  of: (t: Tint, light?: number, tex?: number, to?: (p: Vec3) => Vec3) => Ink;
}

/** An ink of a tint; lightOf() packs a light of 1. */
const ofIn =
  (out: number[], pal: Vec3[], dress: Dress): Stuff['of'] =>
  (t, light = 1, tex = dress.cloth?.[t] ?? CLOTH[t], to) => ({
    out,
    tex,
    w: lightOf(pal, TINT[t]) - 1 + Math.min(light, 1.99),
    to,
  });

/** `pal`: the map's palette, whose order a dress's keeps. */
export const stuffOf = (out: number[], pal: Vec3[], dress: Dress = TERRAN): Stuff => ({
  dress,
  own: (light, tex, to) => ({
    out,
    tex,
    // The palette opens with white.
    w: 2 * (Object.keys(TINT).length + 1) + Math.min(light, 1.99),
    to,
  }),
  of: ofIn(out, pal, dress),
  part: (p, t, light, tex, to) => {
    const [t1, l1, tex1] = dress.inks?.[p] ?? [t, light, tex];
    return ofIn(out, pal, dress)(t1, l1, tex1, to);
  },
});

/** The brushes' textures in the dress's cloths, on the vertices `v` they were drawn to: those of a tint's own cloth. */
export const reclad = (v: number[], pal: Vec3[], { cloth, bank }: Dress) => {
  if (!cloth) {
    return;
  }
  const by = new Map(
    (Object.keys(CLOTH) as Tint[]).map(t => [(lightOf(pal, TINT[t]) - 1) / 2, t] as const),
  );
  for (let i = 0; i < v.length; i += STRIDE) {
    const t = v[i + 8] >= 0 ? by.get(Math.floor(v[i + 9] / 2)) : undefined;
    if (bank !== undefined && (t === 'yard' || t === 'earth') && v[i + 8] !== CLOTH[t]) {
      v[i + 8] = bank;
    } else if (t && v[i + 8] === CLOTH[t]) {
      v[i + 8] = cloth[t] ?? CLOTH[t];
    }
  }
};

/** A chance from 0 to 1 of a place and a number. */
export const chance = (x: number, z: number, k = 0): number => {
  const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
