import { add, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LINK, P, TUBE, panel, rod } from '../../rover/mesh';
import { COPPER, DARK, ENGINE, GREY, GUNMETAL, HULL, LINE, PALE } from '../constants';
import { slab } from '../parts';
import { deck, flank } from './helpers';
import type { Build } from './types';

/** Builds, near by, the open bay behind the spine: its floor, pipes along it, two units and a tank. */
export const bay = ({ o }: Build) => {
  // What the hull leaves bare, near by. Behind the spine, an open bay in the back: pipes along
  // it, two units across it, a tank.
  const bay = [-3.45, -6.1];
  const lay = (x: number, a: number, up = 0.008): Vec3 => P(x, deck(a) + up, a);
  panel(
    o,
    [lay(-0.52, bay[0]), lay(0.52, bay[0]), lay(0.34, bay[1]), lay(-0.34, bay[1])],
    DARK,
    [0, 1, 0],
  );
  for (const [x, r, rgb] of [
    [-0.36, 0.045, COPPER],
    [-0.22, 0.03, GUNMETAL],
    [0.12, 0.03, GUNMETAL],
    [0.24, 0.05, COPPER],
    [0.38, 0.025, GUNMETAL],
  ] as [number, number, number[]][]) {
    rod(o, LINK, lay(x, bay[0] - 0.1, r + 0.01), lay(x * 0.7, bay[1] + 0.15, r + 0.01), r, rgb);
  }
  for (const [a, w, h] of [
    [-4.05, 0.3, 0.1],
    [-5.15, 0.22, 0.13],
  ]) {
    slab(
      o,
      [lay(-w, a, h), lay(-w, a - 0.35, h), lay(-w, a - 0.35), lay(-w, a)],
      [lay(w, a, h), lay(w, a - 0.35, h), lay(w, a - 0.35), lay(w, a)],
      [GREY, LINE, LINE, LINE],
    );
  }
  rod(o, TUBE, lay(-0.08, -4.55, 0.1), lay(-0.08, -5.05, 0.1), 0.09, PALE);
};

/** Builds, near by, on side `s`: the trench under the cockpit with its pipes, the nose's groove and its vents. */
export const trench = ({ o }: Build, s: number) => {
  const { SENSOR } = HULL;
  // A trench along each flank under the cockpit, two pipes in it; a groove along each side of
  // the nose, and two vents on its top.
  panel(
    o,
    [flank(s, 1.2, 0.3), flank(s, -1.15, 0.3), flank(s, -1.15, 0.8), flank(s, 1.2, 0.8)],
    DARK,
    [s, 0, 0],
  );
  rod(o, LINK, flank(s, 1.15, 0.45, 0.05), flank(s, -1.1, 0.45, 0.05), 0.04, COPPER);
  rod(o, LINK, flank(s, 1.15, 0.67, 0.04), flank(s, -1.1, 0.67, 0.04), 0.028, GUNMETAL);
  for (const a of [0.6, -0.5]) {
    rod(o, LINK, flank(s, a, 0.32, 0.05), flank(s, a, 0.78, 0.05), 0.022, GREY);
  }
  panel(
    o,
    [
      flank(s, 1.9, 0.42),
      flank(s, SENSOR - 0.7, 0.42),
      flank(s, SENSOR - 0.7, 0.58),
      flank(s, 1.9, 0.58),
    ],
    LINE,
    [s, 0, 0],
  );
  panel(
    o,
    [
      P(s * 0.12, deck(2.75) + 0.008, 2.75),
      P(s * 0.34, deck(2.75) + 0.008, 2.75),
      P(s * 0.3, deck(1.95) + 0.008, 1.95),
      P(s * 0.12, deck(1.95) + 0.008, 1.95),
    ],
    DARK,
    [0, 1, 0],
  );
};

/** Builds, near by, the pipes on side `s`: along the nose, along the spine's foot and along the engine's cowl. */
export const pipes = ({ o }: Build, s: number, rear: Vec3[], end: Vec3[]) => {
  // Pipes: one along the nose under each shoulder with a branch down, one along the foot of
  // the spine, three along each engine's cowl.
  rod(o, LINK, flank(s, 1.7, 0.2, 0.03), flank(s, 4.4, 0.2, 0.03), 0.022, COPPER);
  rod(o, LINK, flank(s, 2.6, 0.2, 0.03), flank(s, 2.6, 0.75, 0.03), 0.018, GUNMETAL);
  rod(o, LINK, flank(s, 3.7, 0.2, 0.03), flank(s, 3.7, 0.75, 0.03), 0.018, GUNMETAL);
  const [foot0, foot1] = [rear[s > 0 ? 3 : 0], end[s > 0 ? 3 : 0]];
  rod(
    o,
    LINK,
    add(mix(foot0, foot1, 0.06), [s * 0.03, 0.03, 0]),
    add(mix(foot0, foot1, 0.94), [s * 0.03, 0.03, 0]),
    0.028,
    GUNMETAL,
  );
  for (const [deg, a0, a1, rgb] of [
    [50, -1.9, -3.2, COPPER],
    [75, -2.2, -3.3, GUNMETAL],
    [125, -1.9, -2.9, GUNMETAL],
  ] as [number, number, number, number[]][]) {
    const [c, u] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const r = ENGINE.R + 0.012;
    rod(
      o,
      LINK,
      P(s * (ENGINE.X + c * r), ENGINE.Y + u * r, a0),
      P(s * (ENGINE.X + c * r), ENGINE.Y + u * r, a1),
      0.02,
      rgb,
    );
  }
};

/** Builds, near by, the cluster of ducts on the tail. */
export const ducts = ({ o }: Build) => {
  const { TAIL } = HULL;
  // The tail: a cluster of ducts.
  for (const [x, y] of [
    [-0.2, 0.1],
    [0.2, 0.1],
    [0, -0.12],
  ]) {
    rod(o, TUBE, P(x, y, TAIL + 0.05), P(x, y, TAIL - 0.22), 0.11, GUNMETAL);
  }
};
