import { PODS, SHIP_GUNS } from '../../../shared/ship/constants';
import type { Vec3 } from '../../mesh';
import { LINK, P, TUBE, panel, rod } from '../../rover/mesh';
import { DARK, GREY, GUNMETAL, PALE, TEAM, WHITE } from '../constants';
import { across, patch, slab, wing } from '../parts';
import type { Build } from './types';

/** Builds the wing on side `s` and the team's stripe and tip on it. */
export const wings = ({ o, t }: Build, s: number) => {
  // A wing: level from the hull out to the cannon, then swept back and drooping to the tip.
  const [root, mid, end] = [0, 1, 2].map(k => wing(k, s));
  const cols = [PALE, DARK, GREY, WHITE];
  slab(o, root, mid, cols);
  slab(o, mid, end, cols, GREY);
  // The team's stripe across the outer wing, and its tip.
  patch(
    t,
    mid,
    end,
    [
      [0.42, 0.08],
      [0.6, 0.08],
      [0.6, 0.9],
      [0.42, 0.9],
    ],
    TEAM,
  );
  patch(
    t,
    mid,
    end,
    [
      [0.9, 0],
      [1, 0],
      [1, 1],
      [0.9, 1],
    ],
    TEAM,
  );
};

/** Builds the team's fin on side `s` of the hull's back. */
export const fin = ({ t }: Build, s: number) => {
  // A fin on the hull's back, at the edge of its deck, swept back and canted out, in the team's colour.
  const fin = (x: number, y: number, a: number, w: number): Vec3 => P(s * x + w, y, a);
  const foot = (a: number) => across(a)[1] - 0.04;
  slab(
    t,
    [
      fin(0.56, foot(-3.5), -3.5, 0.05),
      fin(0.5, foot(-5.6), -5.6, 0.05),
      fin(0.5, foot(-5.6), -5.6, -0.05),
      fin(0.56, foot(-3.5), -3.5, -0.05),
    ],
    [
      fin(1.25, 2.4, -5.3, 0.03),
      fin(1.25, 2.4, -6.4, 0.03),
      fin(1.25, 2.4, -6.4, -0.03),
      fin(1.25, 2.4, -5.3, -0.03),
    ],
    [TEAM],
    TEAM,
  );
};

/** Builds the laser cannon and the missiles' rail under the wing on side `s`. */
export const arms = ({ o, lod }: Build, s: number) => {
  // The laser cannon slung under the wing: its housing in the leading edge, the barrel, the muzzle.
  const [gx, gy, ga] = SHIP_GUNS[+(s > 0)];
  rod(o, lod ? TUBE : LINK, P(gx, gy, -3.7), P(gx, gy, -1.75), 0.17, GREY);
  rod(o, lod ? TUBE : LINK, P(gx, gy, -1.8), P(gx, gy, ga), 0.065, GUNMETAL);
  if (lod) {
    panel(
      o,
      [0, 1, 2, 3].map(k =>
        P(gx + 0.17 * Math.cos(k * 1.571), gy + 0.17 * Math.sin(k * 1.571), -1.75),
      ),
      DARK,
      [0, 0, -1],
    );
    rod(o, TUBE, P(gx, gy, ga - 0.22), P(gx, gy, ga), 0.095, GUNMETAL);
  }
  // The missiles' rail under the wing, on its pylon.
  const [px, py, pa] = PODS[+(s > 0)];
  if (lod) {
    rod(o, LINK, P(px, py + 0.18, pa - 1.6), P(px, py + 0.18, pa + 0.4), 0.05, DARK);
    rod(o, LINK, P(px, py + 0.18, pa - 0.6), P(px, py + 0.5, pa - 0.9), 0.05, DARK);
  }
};
