// The teleport of the guards' chief as the pass of his specials draws it (specials/pass.ts), at most six draws and as many again for the
// pixel mode's lines, all from the meshes his attacks have.
import type { Vec3 } from '../../mesh';
import { GOING as G } from '../data/going';
import { ARCS, DUSK, EMBERS, FIELD, GRAINS, HEART, LEFT } from './glsl';
import { beat, drawnIn, drunk, folded, gathered, going } from './state';

/** What the pass lends: `lay` starts one of a program's kinds at a place, so much of its light left; `b` and `c` its numbers; the rest draw a mesh of its. */
export interface Lent {
  lay(of: 'wave' | 'flat' | 'bit', k: number, x: number, y: number, z: number, left: number): void;
  b(x: number, y: number, z: number, w: number): void;
  c(x: number, y: number, z: number, w: number): void;
  square(): void;
  ribbons(): void;
  sparks(n?: number): void;
}

const flat = ({ lay, b, c, square }: Lent, kind: number, [x, y, z]: Vec3, r: number, t: number) => {
  lay('flat', kind, x, y, z, 1);
  c(r, G.lift, r, 0);
  b(drawnIn(t), t, 0, gathered(t));
  square();
};

/** All of it at going.t; `mask`: what the pixel mode's lines stay off, alone. */
export const drawGoing = (by: Lent, mask: boolean): void => {
  const { t, at } = going;
  const [x, y, z] = at;
  const { lay, b, sparks, ribbons } = by;
  const dusk = mask ? 0 : drunk(t);
  if (dusk > 0) {
    lay('bit', DUSK, x, y, z, dusk);
    sparks(1);
  }
  if (t < 0) {
    const fold = folded(t);
    if (!mask) {
      flat(by, FIELD, at, G.from + 0.4, t);
    }
    lay('wave', ARCS, x, y, z, 1);
    b(drawnIn(t), t, fold, 0);
    ribbons();
    lay('bit', GRAINS, x, y, z, 1);
    b(drawnIn(t), t, fold, 0);
    sparks();
  } else if (!mask) {
    flat(by, LEFT, at, G.wave.r + 0.4, t);
    lay('bit', EMBERS, x, y, z, 1);
    b(0, t, 0, 0);
    sparks(G.sparks);
  }
  // The light at his heart: it grows as the field gathers, bursts as he is gone, and shuts to a point.
  const { core, heart } = G;
  const g = gathered(t);
  const burst = t < 0 ? folded(t) ** 2 : 1 - t / core.lasts;
  if (burst >= 0) {
    const held = (core.from + (core.to - core.from) * g * g) * beat(t);
    lay('bit', HEART, x, y + heart, z, t < 0 ? Math.min(1, 3 * g) : Math.min(1, 3 * burst));
    const wide = t < 0 ? core.wide * (0.5 + 0.5 * g) : 0.5;
    b(
      wide + (core.bursts - wide) * burst,
      t < 0 ? held + (core.burst - held) * burst : core.burst * burst,
      0.35 + 0.65 * Math.max(g * g * beat(t), burst),
      0.9 * t,
    );
    sparks(1);
  }
};
