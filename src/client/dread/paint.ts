// What the Dreadnought's plates are painted with: a coat worn to the steel at its edges, grime low on it,
// burns, and the reactor's light on what is near it. All in the vertices' colours.
import { MOTTLED, SHINE } from '../mesh';
import type { Vec3 } from '../mesh';
import { fbm } from '../../shared/maths/noise';
import { clamp } from '../../shared/maths/clamp';
import { blend } from '../shape/vec';
import { BEVEL } from './forge';
import type { Ink } from './forge';
import { BURNT, SCORCHED, SOOT, SPILL, STEEL, WARM, WEAR } from './data/paint';

/** How a piece is seen: burnt by the fight (CORE), its reactor out. */
export interface State {
  core: boolean;
  dead: boolean;
  /** How fine it is built (bench.ts). */
  q: number;
}

const spots = (p: Vec3, list: typeof SCORCHED, n: number) => {
  let k = 0;
  for (const [x, y, z, r] of list) {
    const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z) / r;
    k = Math.max(k, clamp((1.15 - d) * 1.5 + (n - 0.5) * 1.1, 0, 1));
  }
  return k;
};

const seen = (rgb: number[], p: Vec3, s: State) => {
  const n = fbm(p[0] * 7 + p[2] * 5, p[1] * 7 - p[2] * 4, 17, 2);
  let c = blend(rgb, SOOT, 0.72 * spots(p, SCORCHED, n));
  if (s.core) {
    c = blend(c, SOOT, 0.8 * spots(p, BURNT, n));
  }
  if (!s.dead) {
    for (const { at, r, core } of SPILL) {
      if (!core || s.core) {
        const k = clamp(1 - Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) / r, 0, 1);
        c = blend(c, WARM, 0.5 * k * k);
      }
    }
  }
  return c;
};

/** Paint over steel: chipped along the bevel, dark on its side, grimy toward the floor. */
export const coat = (rgb: Vec3, s: State, seed = 1): Ink => ({
  layer: MOTTLED,
  q: s.q,
  tint: (p, band) => {
    const g = fbm(p[0] * WEAR.grime + p[2] * 2, p[1] * WEAR.grime, seed, 2);
    const low = clamp(1 - p[1] / 1.1, 0, 1) * 0.35;
    let c = rgb.map(v => v * (1.12 - WEAR.dark * g - low));
    if (band === BEVEL && s.q) {
      const e = fbm(p[0] * WEAR.chip + p[2] * 9, p[1] * WEAR.chip - p[2] * 7, seed + 5, 2);
      c = e > WEAR.bare ? blend(c, STEEL, 0.75) : c.map(v => v * 1.35 + 0.02);
    } else if (band < BEVEL) {
      c = c.map(v => v * 0.55);
    }
    return seen(c, p, s);
  },
});

/** Bare metal, `shine` when it is polished. */
export const metal = (rgb: Vec3, s: State, shine = false): Ink => ({
  layer: shine ? SHINE : -1,
  q: s.q,
  tint: p => {
    const g = fbm(p[0] * 5 + p[2] * 4, p[1] * 5, 3, 2);
    return seen(
      rgb.map(v => v * (1.2 - 0.45 * g)),
      p,
      s,
    );
  },
});

/** A light of one colour. */
export const light = (rgb: readonly number[], { q }: State): Ink => ({
  layer: -2,
  q,
  tint: () => rgb as number[],
});
