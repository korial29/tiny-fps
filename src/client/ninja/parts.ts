// The colours the ninja's weapons are built in (ninja/arms.ts, ninja/bow.ts); their round pieces,
// levels of detail and cache are in shape/ (lathe.ts, cache.ts).
import type { Vec3 } from '../mesh';

/** Steel, dark iron, lacquer, bamboo, cord, feather. */
export const NINJA_STEEL = [0.62, 0.64, 0.68];
export const NINJA_IRON = [0.2, 0.21, 0.23];
export const LACQUER = [0.3, 0.05, 0.04];
export const BAMBOO = [0.66, 0.58, 0.33];
export const CORD = [0.16, 0.05, 0.05];
export const FEATHER = [0.85, 0.83, 0.78];

export const scale = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];
