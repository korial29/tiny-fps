// The Hyoko ship's four rotors: a thin white ring with a line of cyan light, its hub on three stators, three blades
// like a star. All of a pod tilts about its trunnions (wings.ts), within POD.reach of its middle each side.
import { place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { lathed } from '../../caves/ship/kit';
import { BLACK, BLADE, CYAN, FROST, INK, POD, SLATE, SNOW, STEEL, TRUNNION } from './data';
import { bar, cut } from '../lathe';
import { PIVOT_Y, at, outward, placed, podFrames } from '../pods';
import { POD_Y } from '../../../shared/tactics/dropship/data';
import { box, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';
import { eye, flat } from './shell';

const UP: Vec3 = [0, 1, 0];
const O: Vec3 = [0, 0, 0];

export const pods = (all: number[], lod: number, paint: number[], each?: number[][]) => {
  const [{ axes }] = podFrames();
  const right: number[] = [];
  const own: number[] = [];
  ring(own, lod, paint);
  place(right, own, O, [axes[0], axes[1], axes[2].map(v => -v) as Vec3], O, 1);
  if (lod > 2) {
    // The bosses its trunnions turn in, on the ship's own axis.
    const y = PIVOT_Y - POD_Y;
    for (const s of [-1, 1]) {
      const { r } = TRUNNION;
      bar(right, [s * 1.03, y, 0], [s * POD.reach, y, 0], [r + 0.06, r + 0.02], 14, SLATE, 'b');
    }
  }
  placed(all, right, each);
};

const ring = (o: number[], lod: number, paint: number[]) => {
  const { inner, wall, light, lip, shell, hub } = POD;
  if (!lod) {
    const far = [
      [1.09, -0.2],
      [1.09, 0.17],
      [inner, 0.25],
    ] as const;
    cut(o, far, 7, O, UP, k => (k ? paint : SNOW));
    const well = [
      [inner, 0.23],
      [0, 0.23],
    ] as const;
    cut(o, well, 5, O, UP, () => BLACK);
    return;
  }
  const fine = lod > 2;
  const n = fine ? 28 : 12;
  cut(o, fine ? wall : wall.slice(2), n, O, UP, k =>
    fine ? [INK, SLATE, FROST, SNOW][k] : [FROST, SNOW][k],
  );
  lathed(o, light, n, O, UP, { rgb: CYAN, l: -2 });
  if (fine) {
    cut(o, lip, n, O, UP, () => SLATE);
  }
  const well = [
    [inner, lip[1][1]],
    [inner, wall[0][1]],
  ] as const;
  cut(o, well, n, O, UP, () => INK);
  for (let k = 0; k < shell.n; k++) {
    // The four shells round it, fore and aft in the ship's paint; clear of its trunnions.
    const a = ((k + 0.5) * 2 * Math.PI) / shell.n;
    const rgb = k % 2 ? SNOW : paint;
    for (const s of [-1, 1]) {
      const m = a + s * 0.215;
      const q = outward(m, shell.r - 0.02, 0.21, shell.h);
      if (fine) {
        plateOn(o, q, rgb, { from: O, t: 0.05, lod, seed: 501 + 2 * k + s, wear: 0.2 });
      } else {
        const p = outward(m, 1.085, 0.2, shell.h);
        flat(o, p, O, rgb);
      }
    }
    if (fine) {
      // A sensor in the gap between two shells.
      const b = a + Math.PI / 4;
      if (k % 2 === 0) {
        box(o, [1.075 * Math.cos(b), 0.02, 1.075 * Math.sin(b)], [0.05, 0.05, 0.03], SLATE);
      }
    }
  }
  const [r0, r1, r2] = hub.r;
  const [h0, h1, h2] = hub.h;
  const core = [
    [0, h0],
    [r0, h0],
    [r1, h1],
    [r2, h2],
  ] as const;
  cut(
    o,
    fine ? core : core.slice(1),
    fine ? 14 : 6,
    O,
    UP,
    k => (fine ? [CYAN, SNOW, SLATE] : [SNOW, SLATE])[k],
  );
  if (fine) {
    eye(o, [0, h0 - 0.004, 0], [0, -1, 0], r0 * 0.7, 10);
  }
  for (let k = 0; k < 3; k++) {
    // The stators, thin and deep, swept a little.
    const a = (k * 2 * Math.PI) / 3 + 0.5;
    const [p, q] = [
      outward(a, 0.13, 0.035, [-0.3, -0.12]),
      outward(a + 0.12, inner + 0.01, 0.025, [-0.24, -0.12]),
    ];
    wedge(o, p, q, fine ? SLATE : INK, { but: [0, 1] });
  }
};

/** One fan's blades: three, broad and swept like a star's points, a bright edge, the hub's cap in white. */
export const blades = (lod = 2): number[] => {
  const out: number[] = [];
  const { n, r } = BLADE;
  const fine = lod > 2;
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n;
    /** Its section at `d` out: from x0 to x1 along the turn, pitched by `p`, `t` half as thick. */
    const end = (d: number, x0: number, x1: number, p: number, t: number): Quad => {
      const [c, s] = [Math.cos(p), Math.sin(p)];
      const put = (x: number, y: number) =>
        at(a, Math.sqrt(Math.max(0, d * d - x * x * c * c)), x * c - y * s, x * s + y * c);
      return [put(x0, -t), put(x1, -t * 0.4), put(x1, t * 0.4), put(x0, t)];
    };
    const [p, m, q] = [
      end(r[0], -0.06, 0.08, 0.7, 0.022),
      end(0.46, -0.2, 0.19, 0.42, 0.018),
      end(r[1], -0.02, 0.24, 0.25, 0.01),
    ];
    wedge(out, p, m, STEEL, { foot: 1, but: [0, 1] });
    wedge(out, m, q, FROST, { foot: 1, but: [0] });
    if (fine) {
      const [s, t] = [end(0.74, 0.0, 0.232, 0.29, 0.0165), end(0.79, -0.01, 0.238, 0.27, 0.0145)];
      wedge(out, s, t, SLATE, { foot: 1, but: [0, 1] });
    }
  }
  if (fine) {
    const cap = [
      [0.175, -0.03],
      [0.175, 0.06],
      [0.14, 0.12],
      [0.07, 0.15],
      [0, 0.155],
    ] as const;
    cut(out, cap, 14, O, UP, k => [SLATE, SNOW, SNOW, CYAN][k]);
  }
  return out;
};
