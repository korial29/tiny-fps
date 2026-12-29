// The water's surface as he sees it from under it, in the pool and in the well: a sheet just under the one drawn from
// over it (sheets.ts), that shines with what lights it, in ripples that cross. Drawn each frame an eye is in that water.
import { LEVEL } from '../../../shared/caves/drowned.data';
import { spanAt } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { drowned } from '../flow/stretch';
import { SHEETS, UNDER } from './data';

const Y = LEVEL - UNDER.down;
/** A sheet's points and its squares, those with some water in them. */
const gridOf = ([x0, z0, x1, z1]: readonly number[]) => {
  const { step } = UNDER;
  const [nx, nz] = [Math.ceil((x1 - x0) / step) + 1, Math.ceil((z1 - z0) / step) + 1];
  const quads: number[] = [];
  const wet = (i: number, j: number) => !!spanAt(x0 + i * step, Y, z0 + j * step);
  for (let j = 0; j + 1 < nz; j++) {
    for (let i = 0; i + 1 < nx; i++) {
      // One further than the water goes: the rock's skin is off its cells.
      let some = false;
      for (let b = -1; b < 3 && !some; b++) {
        for (let a = -1; a < 3 && !some; a++) {
          some = wet(i + a, j + b);
        }
      }
      if (some) {
        quads.push(j * nx + i);
      }
    }
  }
  return { nx, nz, quads, light: new Float32Array(nx * nz * 3) };
};

export const createUnder = () => {
  const grids = SHEETS.boxes.map(gridOf);
  return (out: Out, eye: Vec3, t: number) => {
    if (!drowned(eye)) {
      return;
    }
    grids.forEach(({ nx, nz, quads, light }, g) => {
      const [x0, z0, x1, z1] = SHEETS.boxes[g];
      // From the tunnel's mouth on: no line of sight before it.
      if (Math.hypot(eye[0] - (x0 + x1) / 2, eye[2] - (z0 + z1) / 2) > 8) {
        return;
      }
      const [near, far] = UNDER.hues[g];
      const u = t * UNDER.speed;
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const [x, z] = [x0 + i * UNDER.step, z0 + j * UNDER.step];
          // Three lines of ripples that cross, each bright along its crests and bent by the others.
          const [p, q] = [x + 0.5 * Math.sin(1.3 * z + u), z + 0.5 * Math.sin(1.5 * x - 0.8 * u)];
          const a = Math.sin(1.45 * p + 0.45 * q + u);
          const b = Math.sin(1.3 * q - 0.7 * p - 1.2 * u);
          const d = Math.sin(p + 1.2 * q + 0.7 * u + 2);
          const crest =
            (1 - Math.abs(a)) ** 2 + (1 - Math.abs(b)) ** 2 + 0.8 * (1 - Math.abs(d)) ** 2;
          // Brightest over him, where he sees out; the water's own dark to its edge.
          const over = Math.hypot(x - eye[0], z - eye[2]) / (0.6 + Y - eye[1]);
          const k = (UNDER.dark + 0.6 * Math.min(1.4, crest)) * (0.35 + 0.9 / (1 + over ** 3));
          const m = 0.5 + 0.5 * Math.sin(0.55 * x - 0.4 * z + 0.3 * u);
          for (let c = 0; c < 3; c++) {
            light[(j * nx + i) * 3 + c] = k * (near[c] + (far[c] - near[c]) * m);
          }
        }
      }
      for (const q of quads) {
        // Seen from below.
        const [a, b, c, d] = [q, q + 1, q + nx + 1, q + nx];
        // Cut one way and the other in turn: all one way, a crest across the cut showed as teeth.
        for (const e of (q + Math.floor(q / nx)) & 1 ? [a, b, c, a, c, d] : [a, b, d, b, c, d]) {
          const x = x0 + (e % nx) * UNDER.step;
          const z = z0 + Math.floor(e / nx) * UNDER.step;
          const l = e * 3;
          out.push(x, Y, z, 0, -1, 0, light[l], light[l + 1], -2, light[l + 2]);
        }
      }
    });
  };
};
