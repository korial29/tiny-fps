// The Hyoko ship's ramp, built round its hinge as ../ramp.ts rampAxes() turns it: a pale deck with thin treads between
// two dark kerbs and their lights; its other face, which shuts the ship, white shells round a cyan joint.
import type { Vec3 } from '../../mesh';
import { RAMP_L, RAMP_T, RAMP_W } from '../../../shared/tactics/dropship/data';
import { paired } from '../../caves/ship/kit';
import { BLACK, CYAN, FROST, INK, SLATE, SNOW, STEEL } from './data';
import { bar } from '../lathe';
import { box } from '../solid';
import type { Quad } from '../solid';
import { flat, shell } from './shell';

const on = (x0: number, x1: number, z0: number, z1: number, y: number): Quad => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];

export const ramp = (out: number[], lod: number, paint: number[]) => {
  const [w, l, t] = [RAMP_W / 2, RAMP_L, RAMP_T];
  const fine = lod > 2;
  box(out, [0, -t / 2, l / 2], [w, t / 2, l / 2], lod ? SLATE : FROST, {
    bevel: fine ? 0.025 : 0,
    foot: 1,
  });
  if (!lod) {
    return;
  }
  const low: Vec3 = [0, -5, 1];
  // The deck in two plates, a stroke of paint at its lip.
  for (const [k, [a, b]] of [
    [0.08, 1.2],
    [1.23, 2.3],
  ].entries()) {
    shell(out, on(-1.02, 1.02, a, b, 0), FROST, { from: low, t: 0.012, lod, seed: 511 + k });
  }
  const n = fine ? 13 : 5;
  for (let k = 0; k < n; k++) {
    const z = 0.2 + (k * 1.98) / (n - 1);
    box(out, [0, 0.016, z], [0.94, 0.012, fine ? 0.016 : 0.03], INK, { foot: 1, but: [0, 3, 5] });
  }
  flat(out, on(-0.98, 0.98, 2.33, 2.42, 0.004), low, paint);
  box(out, [0, -0.03, l - 0.04], [w - 0.04, 0.035, 0.045], STEEL, { foot: 1 });
  paired(out, o => {
    // The kerbs, low where the doorway's corners come down on them, shut; their light on the inside.
    box(o, [1.15, 0.03, 0.75], [0.09, 0.045, 0.68], INK, { bevel: fine ? 0.02 : 0, but: [0] });
    box(o, [1.15, 0.008, 1.92], [0.09, 0.022, 0.47], INK, { but: [0] });
    flat(o, on(1.03, 1.05, 0.1, 2.36, 0.02), low, CYAN, -2);
  });
  under(out, lod, paint);
};

const under = (out: number[], lod: number, paint: number[]) => {
  const y = -RAMP_T;
  const from: Vec3 = [0, 5, 1];
  const plate = (q: Quad, rgb: readonly number[], seed: number, cut = false) =>
    shell(out, q, rgb, { from, t: 0.045, lod, seed, cut });
  plate(on(-1.16, 1.16, 1.34, 2.42, y), SNOW, 521);
  plate(on(-1.16, -0.2, 0.1, 1.26, y), SNOW, 522, true);
  plate(on(0.2, 1.16, 0.1, 1.26, y), SNOW, 523, true);
  plate(on(-0.16, 0.16, 0.1, 1.26, y), paint, 524);
  flat(out, on(-1.16, 1.16, 1.285, 1.315, y - 0.012), from, CYAN, -2);
  if (lod < 3) {
    return;
  }
  // The upper shell's window, a slit; the latches that hold it shut; the lugs of its rams.
  flat(out, on(-0.62, 0.62, 1.84, 1.98, y - 0.049), from, BLACK);
  flat(out, on(-0.56, 0.56, 1.905, 1.915, y - 0.053), from, CYAN, -2);
  paired(out, o => {
    box(o, [0.98, y - 0.045, 2.2], [0.1, 0.02, 0.05], SLATE);
    bar(o, [1.0, y - 0.05, 2.2], [1.2, y - 0.05, 2.2], [0.025, 0.025], 8, STEEL, true);
    box(o, [1.17, y - 0.02, 0.6], [0.05, 0.045, 0.1], SLATE, { bevel: 0.018 });
  });
};
