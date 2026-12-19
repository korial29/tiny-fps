// Seraphfall's materials (docs/SERAPH.md "Materials"): what each piece of the angel is made of, told
// to the map's shader (glsl.ts) by the vertex's layer. Flat colours all (under 0), between the plain
// one (-1) and the glossy steel and gold of mesh.ts, which have their own layers.
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { clamp } from '../../shared/maths/clamp';
import { TAU } from '../../shared/physics';

export const BONY = -0.98;
export const IRONY = -0.96;
export const FLESHY = -0.94;
/** Squared limestone: the ruins' walls round the camps, their courses and joints drawn crisp (glsl.ts). */
export const STONY = -0.985;
/**
 * The ruins' laid and loose blocks (ruins/block.ts, 2026-12-19): bone's material, as they were
 * drawn before (within BONY's band), with the stone's drawn weathering over it (glsl.ts, drawn.ts).
 */
export const BLOCKY = -0.977;
/** A feather's shaft, and the thick edge of one that stands. */
export const HORNY = -0.93;
/**
 * Hell's rock (seraph/hell.ts): basalt in plates, the cracks between them glowing. A vertex says
 * how hot it is, 0 to 1, within HEAT of the layer either way (`basalt()`): cool on the tops a
 * runner walks, hot under the islets and by the lava.
 */
export const BASALT = -0.95;
export const HEAT = 0.003;
/** The river of lava and its falls: molten, a crust drifting on it, glowing whole. */
export const MOLTEN = -0.97;

/** The layer of basalt `heat` hot (0 to 1). */
export const basalt = (heat: number) => BASALT + HEAT * (2 * clamp(heat) - 1);

/**
 * A feather's layer also says which way its shaft runs (one of WAYS azimuths, toward the tip) and
 * how far off it the vertex is (as a share of one of WIDTHS, metres): from VANES up, a slot of
 * SLOT for each pair, the offset moving within the slot and well clear of its ends.
 */
export const VANES = -0.92;
export const WAYS = 48;
export const WIDTHS = [1.5, 3, 5, 11];
export const SLOT = 0.002;
/** The share of a slot the offset takes either side of its middle. */
export const SWAY = 0.35;

/** The layer of the feather whose shaft runs through `root` along `dir`, at `off` metres off it, `wide` metres being its widest half. */
export const vaned = (dir: Vec3, wide: number, off: number) => {
  const way = (Math.round((Math.atan2(dir[2], dir[0]) / TAU) * WAYS) + WAYS) % WAYS;
  const size = Math.max(
    0,
    WIDTHS.findIndex(w => w >= wide),
  );
  return (
    VANES + (way + size * WAYS + 0.5 + SWAY * Math.max(-1, Math.min(1, off / WIDTHS[size]))) * SLOT
  );
};

/** The layer `l` of a feather, once its vertex is mirrored in z: its shaft runs the other way along z. */
export const unturned = (l: number) => {
  if (l < VANES || l >= VANES + WAYS * WIDTHS.length * SLOT) {
    return l;
  }
  const slot = Math.floor((l - VANES) / SLOT);
  const way = slot % WAYS;
  return l + (((WAYS - way) % WAYS) - way) * SLOT;
};

/** How far `q` is from `root` along `x`, metres. */
export const across = (root: Vec3, q: Vec3, x: Vec3) =>
  (q[0] - root[0]) * x[0] + (q[1] - root[1]) * x[1] + (q[2] - root[2]) * x[2];

/** Makes of `as` (a layer, or a place's own) the vertices written to `o` since the float `from` that have no material yet. */
export const cast = (o: number[], from: number, as: number | ((p: Vec3) => number)) => {
  for (let i = from; i < o.length; i += STRIDE) {
    if (o[i + 8] == -1) {
      o[i + 8] = typeof as == 'number' ? as : as([o[i], o[i + 1], o[i + 2]]);
    }
  }
};
